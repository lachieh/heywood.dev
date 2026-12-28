import mdx from "@mdx-js/rollup";
import rehypeShiki from "@shikijs/rehype";
import { globSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import { normalizePath, type Plugin } from "vite-plus";
import { CATALOGUE_CODE_THEME } from "./code-theme.ts";
import {
  parseFrontmatter,
  postHeadings,
  proseWords,
  slugOfFile,
  splitFrontmatter,
} from "../frontmatter.ts";
import { remarkLinkPreviews } from "./link-previews.ts";
import { remarkAlerts } from "./remark-alerts.ts";
import { remarkHeadingIds } from "./remark-heading-ids.ts";

const FRONTMATTER_QUERY = "?frontmatter";
const POSTS = "src/posts/*/post.mdx";
const METADATA = "virtual:post-frontmatter";
const BODIES = "virtual:post-bodies";

function publishedFiles(root: string): string[] {
  return globSync(POSTS, { cwd: root })
    .sort()
    .flatMap((file) => {
      const { block } = splitFrontmatter(readFileSync(join(root, file), "utf8"));
      if (parseFrontmatter(block, file).draft) return [];
      // A slug used as a literal glob must not contain pattern characters.
      const path = normalizePath(file);
      slugOfFile(path);
      return [`/${path}`];
    });
}

/** Both imports use the same paths. Only the reading route needs the compiled bodies. */
export function writingPosts(): Plugin {
  let files: string | string[];
  return {
    name: "heywood.dev:writing-posts",
    enforce: "pre",
    configResolved({ command, root }) {
      // Keep Vite's glob watching new posts in dev. Build only the published module graph.
      files = command === "serve" ? `/${POSTS}` : publishedFiles(root);
    },
    resolveId(id) {
      return id === METADATA || id === BODIES ? `\0${id}` : null;
    },
    async load(id) {
      if (id === `\0${METADATA}` || id === `\0${BODIES}`) {
        if (files.length === 0) return "export default {};";
        const options = {
          import: "default",
          eager: true,
          ...(id === `\0${METADATA}` ? { query: FRONTMATTER_QUERY } : {}),
        };
        return `export default import.meta.glob(${JSON.stringify(files)}, ${JSON.stringify(options)});`;
      }
      if (!id.endsWith(`.mdx${FRONTMATTER_QUERY}`)) return null;
      const file = id.slice(0, -FRONTMATTER_QUERY.length);
      this.addWatchFile(file);
      const { block, body } = splitFrontmatter(await readFile(file, "utf8"));
      return `export default ${JSON.stringify({ block, words: proseWords(body), headings: postHeadings(body) })};`;
    },
  };
}

export function writingMdx({
  cacheFile,
  cacheOnly,
}: {
  cacheFile: string;
  cacheOnly: boolean;
}): Plugin {
  const plugin = mdx({
    remarkRehypeOptions: { footnoteLabelProperties: {} },
    remarkPlugins: [
      remarkFrontmatter,
      remarkGfm,
      remarkAlerts,
      remarkHeadingIds,
      [
        remarkLinkPreviews,
        { cacheFile, ...(cacheOnly ? { fetchPage: async () => undefined } : {}) },
      ],
    ],
    rehypePlugins: [
      [rehypeShiki, { theme: CATALOGUE_CODE_THEME, langs: ["ts", "tsx", "css", "sh", "text"] }],
    ],
  }) as Plugin & { transform: (code: string, id: string) => unknown };
  const transform = plugin.transform;
  return {
    ...plugin,
    enforce: "pre",
    transform(code, id) {
      // The MDX plugin drops the query; metadata imports must never compile the post body.
      return id.includes("?") ? null : transform.call(this, code, id);
    },
  } as Plugin;
}
