import type { HeadMeta } from "./head";

interface OpenGraphPage {
  title: string;
  description: string;
  url: string;
  siteName: string;
  /** An absolute URL, its size in pixels, and what it shows. */
  image: { url: string; width: number; height: number; alt: string };
}

interface OpenGraphArticle extends OpenGraphPage {
  published: string;
  modified?: string;
}

function openGraphPage(page: OpenGraphPage, type: "website" | "article"): HeadMeta {
  return [
    { property: "og:title", content: page.title },
    { property: "og:description", content: page.description },
    { property: "og:type", content: type },
    { property: "og:url", content: page.url },
    { property: "og:site_name", content: page.siteName },
    { property: "og:image", content: page.image.url },
    { property: "og:image:width", content: String(page.image.width) },
    { property: "og:image:height", content: String(page.image.height) },
    { property: "og:image:alt", content: page.image.alt },
    // X reads the title, description and image from the Open Graph tags.
    { name: "twitter:card", content: "summary_large_image" },
  ];
}

export function openGraphWebsite(page: OpenGraphPage): HeadMeta {
  return openGraphPage(page, "website");
}

export function openGraphArticle(article: OpenGraphArticle): HeadMeta {
  return [
    ...openGraphPage(article, "article"),
    { property: "article:published_time", content: article.published },
    ...(article.modified === undefined
      ? []
      : [{ property: "article:modified_time", content: article.modified }]),
  ];
}
