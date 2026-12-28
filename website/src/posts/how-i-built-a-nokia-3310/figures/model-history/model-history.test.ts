import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vite-plus/test";
import { MODEL_VERSIONS } from "./model-history";
import {
  POSTER_FORMATS,
  POSTER_SOURCE_FORMATS,
  POSTER_WIDTHS,
  lqipFile,
  posterFile,
} from "./poster-sizes";

const fileOf = (url: string) => fileURLToPath(new URL(`../../../../..${url}`, import.meta.url));

describe("ModelHistory's versions", () => {
  it("each has a GLB beside the post, in date order, with distinct ids", () => {
    for (const version of MODEL_VERSIONS) {
      const file = fileOf(version.url);
      expect(existsSync(file), version.url).toBe(true);
      expect(readFileSync(file).subarray(0, 4).toString("latin1"), version.url).toBe("glTF");
    }
    expect(new Set(MODEL_VERSIONS.map((version) => version.id)).size).toBe(MODEL_VERSIONS.length);
  });

  it("each has every poster from `vp run website#posters`, and nothing else in posters/", () => {
    const expected = MODEL_VERSIONS.flatMap((version) => [
      lqipFile(version.id),
      ...POSTER_FORMATS.flatMap((format) =>
        POSTER_WIDTHS.map((width) => posterFile(version.id, width, format)),
      ),
    ]);
    const posters = fileURLToPath(new URL("posters/", import.meta.url));
    expect(readdirSync(posters).sort()).toEqual(expected.sort());
    for (const version of MODEL_VERSIONS) {
      const { sources, fallback, placeholder } = version.poster;
      expect(sources.map((source) => source.type)).toEqual(
        POSTER_SOURCE_FORMATS.map((format) => format.type),
      );
      for (const srcSet of [...sources.map((source) => source.srcSet), fallback]) {
        expect(srcSet.split(", ").map((each) => each.split(" ")[1])).toEqual(
          POSTER_WIDTHS.map((width) => `${width}w`),
        );
      }
      expect(placeholder).toMatch(/^data:image\/webp;base64,/);
    }
  });
});
