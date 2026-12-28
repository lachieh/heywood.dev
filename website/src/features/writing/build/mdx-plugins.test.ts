import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build, createServer, type InlineConfig } from "vite-plus";
import { expect, it, onTestFinished, vi } from "vite-plus/test";
import { writingPosts, writingMdx } from "./mdx-plugins";

async function post(root: string, slug: string, marker: string, draft: boolean) {
  const dir = join(root, "src/posts", slug);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "figure.js"), `export function Figure() { return "${marker}Figure" }`);
  await writeFile(join(dir, "image.txt"), `${marker}Asset`);
  await writeFile(
    join(dir, "post.mdx"),
    `---
title: ${marker}Title
summary: ${marker}Summary
date: 2026-01-01
draft: "${draft}"
---

import { Figure } from "./figure.js"
import image from "./image.txt?url"

## ${marker}Heading

${marker}Body

<Figure />

<img src={image} />

{/* ${marker}Source */}
`,
  );
}

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "writing-"));
  onTestFinished(() => rm(root, { recursive: true, force: true }));
  await symlink(
    new URL("../../../../node_modules", import.meta.url),
    join(root, "node_modules"),
    "dir",
  );
  // Exercise the real consumers, with only synthetic posts available to their imports.
  const writing = join(root, "src/features/writing");
  await mkdir(writing, { recursive: true });
  for (const file of ["posts.ts", "bodies.ts", "frontmatter.ts"]) {
    await copyFile(new URL(`../${file}`, import.meta.url), join(writing, file));
  }
  await writeFile(
    join(root, "entry.js"),
    `
    export { POSTS } from "./src/features/writing/posts";
    export { POST_BODIES } from "./src/features/writing/bodies";
  `,
  );
  return {
    root,
    cacheDir: join(root, ".vite"),
    configFile: false,
    logLevel: "silent",
    plugins: [writingPosts(), writingMdx({ cacheFile: join(root, "cache.json"), cacheOnly: true })],
  } satisfies InlineConfig;
}

it.each([true, false])(
  "excludes draft files, text and imports from production (published posts: %s)",
  async (published) => {
    const config = await fixture();
    if (published) await post(config.root, "public-post", "Published", false);
    await post(config.root, "private-post", "Unpublished", true);
    await build({
      ...config,
      build: {
        rolldownOptions: {
          input: join(config.root, "entry.js"),
          preserveEntrySignatures: "strict",
        },
        assetsInlineLimit: 0,
        sourcemap: true,
      },
    });
    const dist = join(config.root, "dist");
    const files = await readdir(dist, { recursive: true, withFileTypes: true });
    let assets = "";
    for (const file of files) {
      if (!file.isFile()) continue;
      const path = join(file.parentPath, file.name);
      const content = await readFile(path, "utf8");
      expect(path.includes("private-post")).toBe(false);
      expect(content.includes("private-post")).toBe(false);
      expect(content.includes("Unpublished")).toBe(false);
      if (!file.name.endsWith(".map")) assets += content;
    }
    expect(assets).not.toBe("");
    for (const marker of [
      "public-post",
      "PublishedTitle",
      "PublishedBody",
      "PublishedFigure",
      "PublishedAsset",
    ]) {
      expect(assets.includes(marker), marker).toBe(published);
    }
  },
);

it("discovers and renders drafts with their own MDX imports in development", async () => {
  const config = await fixture();
  await post(config.root, "public-post", "Published", false);
  const server = await createServer({
    ...config,
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  onTestFinished(() => server.close());
  const load = () => server.ssrLoadModule("/entry.js");
  expect((await load()).POSTS).toHaveLength(1);
  await post(config.root, "private-post", "Unpublished", true);
  server.watcher.emit("add", join(config.root, "src/posts/private-post/post.mdx"));
  await vi.waitFor(async () => {
    expect((await load()).POSTS).toContainEqual(
      expect.objectContaining({ slug: "private-post", title: "UnpublishedTitle" }),
    );
  });
  const { POST_BODIES } = await load();
  const html = renderToStaticMarkup(createElement(POST_BODIES["private-post"]));
  expect(html).toContain("UnpublishedBody");
  expect(html).toContain("UnpublishedFigure");
});
