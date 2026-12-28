import { renderSitemap } from "@heywood.dev/seo";
import { site } from "../../app/site";
import { EXPERIMENTS } from "../experiments/content";
import { ROUTED_SECTIONS } from "../sections/sections";
import { sitePath } from "../shell/links";
import { POSTS, postPath } from "../writing/posts";
import { pageUrl } from "./site";

export interface PublicPage {
  readonly path: string;
  /** What its share image says. */
  readonly title: string;
  /** The day its content last changed, for the pages that record one. */
  readonly lastmod?: string;
  /** Drafts are pages only outside production builds. */
  readonly draft?: boolean;
}

/** Every public page. The sitemap and the share images both come from this list. */
export const PUBLIC_PAGES: readonly PublicPage[] = [
  { path: "/", title: site.authorName },
  ...ROUTED_SECTIONS.map(({ route, title }) => ({ path: route, title })),
  ...EXPERIMENTS.page[0].entries.map(({ title, link }) => ({ path: sitePath(link.page), title })),
  ...POSTS.map((post) => ({
    path: postPath(post),
    title: post.title,
    lastmod: post.updated ?? post.date,
    draft: post.draft,
  })),
];

export function renderSiteSitemap() {
  return renderSitemap(PUBLIC_PAGES.map(({ path, lastmod }) => ({ url: pageUrl(path), lastmod })));
}
