import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  LQIP_SOURCE_WIDTH,
  LQIP_WIDTH,
  POSTER_FORMATS,
  POSTER_WIDTHS,
  lqipFile,
  posterFile,
} from "./poster-sizes.ts";

const ORIGIN = process.env.POSTER_ORIGIN ?? "http://localhost:3000";
const MODULE = `/@fs${fileURLToPath(new URL("render-poster.tsx", import.meta.url))}`;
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

function open(url: string): void {
  for (let attempt = 0; attempt < 2; attempt++) {
    browser("open", url);
    if (browser("get", "url").trim() === url) return;
  }
  throw new Error(`The browser didn't open ${url}.`);
}

open(`${ORIGIN}/writing`);
try {
  const ids = evaluate(`import(${JSON.stringify(MODULE)}).then((m) => m.VERSION_IDS)`);
  if (!Array.isArray(ids)) throw new Error("The dev server did not list the versions.");
  mkdirSync(POSTERS, { recursive: true });
  const render = (file: string, call: string, type: string) => {
    const url = evaluate(`import(${JSON.stringify(MODULE)}).then((m) => m.renderPoster(${call}))`);
    if (typeof url !== "string" || !url.startsWith(`data:${type};base64,`)) {
      throw new Error(`${file} came back as something other than ${type}.`);
    }
    writeFileSync(new URL(file, POSTERS), Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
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
} finally {
  browser("close");
}
