// The posts' compiled MDX, by slug: only the post route imports this, so its chunk carries them.
import type { MDXContent } from "mdx/types";
import modules from "virtual:post-bodies";
import { slugOfFile } from "./frontmatter";

export const POST_BODIES: Readonly<Record<string, MDXContent>> = Object.fromEntries(
  Object.entries(modules).map(([file, body]) => [slugOfFile(file), body]),
);
