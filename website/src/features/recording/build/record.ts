// Records a post's clip: `vp run website#record <slug>/<name>`. See website/README.md, "Video".
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer, type Plugin } from "vite-plus";
import { PIXEL_RATIO } from "../clip.ts";
import { Tab } from "./browser.ts";

const WEBSITE = fileURLToPath(new URL("../../../../", import.meta.url));
const STAGE = "/__recording";

/** Serves the stage from the recorder's own server, so the site has no route for it. */
const stagePage: Plugin = {
  name: "heywood.dev:recording-stage",
  enforce: "pre",
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      if (request.url !== STAGE) return next();
      readFile(new URL("../stage.html", import.meta.url), "utf8")
        .then((html) => server.transformIndexHtml(STAGE, html))
        .then((html) => response.setHeader("Content-Type", "text/html").end(html))
        .catch(next);
    });
  },
};

function encoder(fps: number, file: string) {
  const input = `-f image2pipe -c:v png -framerate ${fps} -i -`;
  const convert = "-vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p";
  const color = "-color_primaries bt709 -color_trc bt709 -colorspace bt709";
  const encode = `-c:v libx264 -preset slow -crf 14 ${color} -movflags +faststart`;
  const child = spawn(
    "ffmpeg",
    [...`-y -loglevel error ${input} ${convert} ${encode}`.split(" "), file],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = new Promise<void>((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg exited with ${code}.`)),
    );
  });
  // A write that fails reports through `done`, with ffmpeg's own message above it.
  child.stdin.on("error", () => {});
  done.catch(() => {});
  return {
    async write(frame: Buffer) {
      if (!child.stdin.write(frame)) await Promise.race([once(child.stdin, "drain"), done]);
    },
    finish() {
      child.stdin.end();
      return done;
    },
  };
}

async function record(name: string | undefined): Promise<void> {
  process.env.FEEDBACK_THREAD = "off";
  const server = await createServer({
    root: WEBSITE,
    configFile: `${WEBSITE}vite.config.ts`,
    plugins: [stagePage],
    server: { port: 4310, open: false },
    logLevel: "error",
  });
  try {
    await server.listen();
    const tab = await Tab.open();
    await tab.send("Page.navigate", { url: new URL(STAGE, server.resolvedUrls!.local[0]).href });
    await tab.waitFor("window.recordingStage !== undefined");
    const clips = await tab.evaluate<string[]>("recordingStage.clips()");
    if (name === undefined || !clips.includes(name)) {
      throw new Error(`Name a clip to record:\n${clips.map((clip) => `  ${clip}`).join("\n")}`);
    }

    const { width, height, fps, seconds } = await tab.evaluate<{
      width: number;
      height: number;
      fps: number;
      seconds: number;
    }>(`recordingStage.open(${JSON.stringify(name)})`);
    await tab.send("Emulation.setDeviceMetricsOverride", {
      width: width / PIXEL_RATIO,
      height: height / PIXEL_RATIO,
      deviceScaleFactor: PIXEL_RATIO,
      mobile: false,
    });
    await tab.networkIdle();
    await tab.evaluate("recordingStage.dress()");
    await tab.networkIdle();

    const file = `${WEBSITE}.data/recordings/${name}.mp4`;
    mkdirSync(dirname(file), { recursive: true });
    const video = encoder(fps, file);
    const frames = Math.round(seconds * fps);
    for (let index = 0; index < frames; index++) {
      await tab.evaluate(`recordingStage.seek(${(index * 1000) / fps})`);
      const image = await tab.screenshot();
      if (index === 0) writeFileSync(file.replace(/mp4$/, "png"), image);
      await video.write(image);
      if (index % fps === 0) console.log(`${index / fps} of ${seconds} s`);
    }
    await video.finish();
    console.log(`${relative(process.cwd(), file)}: ${width}×${height}, ${seconds} s, ${fps} fps`);
  } finally {
    Tab.close();
    await server.close();
  }
}

record(process.argv[2]).then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
