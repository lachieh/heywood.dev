// The posts in `src/posts/<slug>/post.mdx`, read from their frontmatter at build time. The Writing
// index, the post pages, the feed, the sitemap and the homepage phone's Writing list all read
// this one list.
import files from "virtual:post-frontmatter";
import {
  parseFrontmatter,
  readingMinutes,
  slugOfFile,
  type PostHeading,
  type PostMeta,
} from "./frontmatter";

/** What the `?frontmatter` import of an `.mdx` file gives (vite.config.ts `writingPosts`). */
export interface FrontmatterModule {
  readonly block: string;
  readonly words: number;
  readonly headings: readonly PostHeading[];
}

export interface Post extends PostMeta {
  readonly slug: string;
  /** The LCD row: `lcd`, else the title. */
  readonly row: string;
  readonly minutes: number;
  /** Its `##` and `###` headings, for the contents column. */
  readonly headings: readonly PostHeading[];
}

/** Posts from their files' frontmatter, newest first; drafts only when `drafts`. */
export function postsFrom(
  files: Readonly<Record<string, FrontmatterModule>>,
  { drafts }: { drafts: boolean },
): Post[] {
  return Object.entries(files)
    .map(([file, { block, words, headings }]): Post => {
      const meta = parseFrontmatter(block, file);
      return {
        ...meta,
        slug: slugOfFile(file),
        row: meta.lcd ?? meta.title,
        minutes: readingMinutes(words),
        headings,
      };
    })
    .filter((post) => drafts || !post.draft)
    .sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1));
}

/** Every published post (and, outside production builds, the drafts), newest first. */
export const POSTS: readonly Post[] = postsFrom(files, { drafts: !import.meta.env.PROD });

export const postPath = (post: Pick<Post, "slug">) => `/writing/${post.slug}` as const;

export function postBySlug(slug: string): Post | undefined {
  return POSTS.find((post) => post.slug === slug);
}
