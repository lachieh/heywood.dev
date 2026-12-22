// Renders every version's poster at every width and format into posters/, through render-poster.tsx
// in a browser on the running dev server: `vp run website#posters` (POSTER_ORIGIN overrides
// http://localhost:3000). Rerun it after changing a model, the stage's studio or camera, or a size.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import {
  LQIP_SOURCE_WIDTH,
  LQIP_WIDTH,
  POSTER_FORMATS,
  POSTER_WIDTHS,
  lqipFile,
  posterFile,
} from "./poster-sizes.ts";

const ORIGIN = process.env.POSTER_ORIGIN ?? "http://localhost:3000";
const MODULE = "/src/posts/how-i-built-a-nokia-3310/figures/model-history/render-poster.tsx";
const POSTERS = new URL("posters/", import.meta.url);
const SESSION = "model-history-posters";

function browser(...args: string[]): string {
  return execFileSync("agent-browser", ["--session", SESSION, ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}

function evaluate(script: string): unknown {
  let output: string;
  try {
    output = browser("--json", "eval", script);
  } catch (error) {
    const { stdout } = error as { stdout?: string };
    throw new Error(stdout ?? String(error));
  }
  return (JSON.parse(output) as { data: { result: unknown } }).data.result;
}

browser("open", `${ORIGIN}/writing`);
try {
  const ids = evaluate(`import(${JSON.stringify(MODULE)}).then((m) => m.VERSION_IDS)`);
  if (!Array.isArray(ids)) throw new Error("The dev server did not list the versions.");
  // Written once every one is drawn: each new file reloads the page the renderer runs in.
  const drawn = new Map<string, Buffer>();
  const render = (file: string, call: string, type: string) => {
    const url = evaluate(`import(${JSON.stringify(MODULE)}).then((m) => m.renderPoster(${call}))`);
    if (typeof url !== "string" || !url.startsWith(`data:${type};base64,`)) {
      throw new Error(`${file} came back as something other than ${type}.`);
    }
    drawn.set(file, Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
    console.log(file);
  };
  for (const id of ids as string[]) {
    const name = JSON.stringify(id);
    for (const width of POSTER_WIDTHS) {
      for (const format of POSTER_FORMATS) {
        const extension = JSON.stringify(format.extension);
        render(posterFile(id, width, format), `${name}, ${width}, ${extension}`, format.type);
      }
    }
    render(lqipFile(id), `${name}, ${LQIP_SOURCE_WIDTH}, "webp", ${LQIP_WIDTH}`, "image/webp");
  }
  mkdirSync(POSTERS, { recursive: true });
  for (const [file, bytes] of drawn) writeFileSync(new URL(file, POSTERS), bytes);
} finally {
  browser("close");
}
