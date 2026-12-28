// Holds `public/og/` to the pages' titles. `vp run website#share-images` runs this file with
// SHARE_IMAGES=write, which redraws them instead.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vite-plus/test";
import { site } from "../../../app/site";
import { PUBLIC_PAGES } from "../public-pages";
import { shareImagePath } from "../share-image-path";
import { drawShareImage, encodePng, showsImage } from "./share-image";

const publicFile = (path: string) =>
  fileURLToPath(new URL(`../../../../public${path}`, import.meta.url));

// A draft's title must not reach production inside an image.
const pages = PUBLIC_PAGES.filter(({ draft }) => !draft);

it.each(pages.map(({ path, title }) => [path, title]))("%s has its share image", (path, title) => {
  const file = publicFile(shareImagePath(path));
  const image = drawShareImage(title, site.name);
  if (process.env.SHARE_IMAGES === "write") {
    mkdirSync(publicFile("/og"), { recursive: true });
    writeFileSync(file, encodePng(image));
  }
  const current = existsSync(file) && showsImage(readFileSync(file), image);
  expect(current, `${file} is out of date: run "vp run website#share-images"`).toBe(true);
});

it("has no image for a page that is not public", () => {
  // Doom's page exists only where its package is built.
  const known = new Set([...pages.map(({ path }) => path), "/games/doom"].map(shareImagePath));
  for (const name of readdirSync(publicFile("/og"))) expect(known).toContain(`/og/${name}`);
});
