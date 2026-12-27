import type { RootRouteOptions } from "@tanstack/react-router";
import type { ExperimentMetadata } from "@heywood.dev/experiments";
import globalCss from "../../app/global.css?url";
import { jsonLd, openGraphArticle, openGraphWebsite, titleAndDescription } from "@heywood.dev/seo";
import { site } from "../../app/site";
import type { Section, SectionId } from "../sections/section";
import { postPath, type Post } from "../writing/posts";
import { FEED_LINK } from "./feed-link";
import { SHARE_IMAGE_SIZE, shareImagePath } from "./share-image-path";

/** The one URL of the page at `path`: its canonical link, its sitemap entry and its `og:url`. */
export const pageUrl = (path: string) => `${site.url}${path}`;

const PERSON_ID = `${site.url}/#person`;
const WEBSITE_ID = `${site.url}/#website`;

/** The records every page's graph shares: the site, and the person it is about. */
const IDENTITY = [
  {
    "@type": "Person",
    "@id": PERSON_ID,
    name: site.authorName,
    url: pageUrl("/"),
    jobTitle: site.jobTitle,
    sameAs: [...site.sameAs],
  },
  {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: site.name,
    url: pageUrl("/"),
    description: site.description,
    inLanguage: "en",
    publisher: { "@id": PERSON_ID },
  },
] as const;

type PageType = "WebPage" | "ProfilePage" | "CollectionPage" | "ContactPage";

const SECTION_PAGE_TYPES: Partial<Record<SectionId, PageType>> = {
  about: "ProfilePage",
  writing: "CollectionPage",
  experiments: "CollectionPage",
  games: "CollectionPage",
  contact: "ContactPage",
};

export interface PageHeadInput {
  /** The canonical path, `/` for home. */
  path: string;
  /** What the page is called, without the site's name. */
  title: string;
  description: string;
  type?: PageType;
}

function shared({ path, title, description }: PageHeadInput) {
  return {
    title,
    description,
    url: pageUrl(path),
    siteName: site.name,
    image: { url: pageUrl(shareImagePath(path)), ...SHARE_IMAGE_SIZE, alt: title },
  };
}

/** The head of every public page but a post. */
export function pageHead(input: PageHeadInput) {
  const { path, title, description, type = "WebPage" } = input;
  const url = pageUrl(path);
  return {
    meta: [
      ...titleAndDescription(`${site.name} — ${title}`, description),
      ...openGraphWebsite(shared(input)),
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      jsonLd({
        "@context": "https://schema.org",
        "@graph": [
          ...IDENTITY,
          {
            "@type": type,
            "@id": `${url}#page`,
            url,
            name: title,
            description,
            inLanguage: "en",
            isPartOf: { "@id": WEBSITE_ID },
            ...(type === "ProfilePage" ? { mainEntity: { "@id": PERSON_ID } } : {}),
          },
        ],
      }),
    ],
  };
}

export function homeHead() {
  return pageHead({ path: "/", title: site.authorName, description: site.description });
}

export function sectionHead({ id, route, title, description }: Section) {
  return pageHead({ path: route, title, description, type: SECTION_PAGE_TYPES[id] });
}

/** An experiment's own routes are views of one page, so they all name its first as canonical. */
export function experimentHead(
  slug: string,
  { title, description }: Pick<ExperimentMetadata, "title" | "description">,
) {
  return pageHead({ path: `/experiments/${slug}`, title, description });
}

/** A post's head: its title, description, canonical URL, Open Graph article and JSON-LD. */
export function postHead(post: Post) {
  const page = shared({ path: postPath(post), title: post.title, description: post.summary });
  return {
    meta: [
      ...titleAndDescription(`${post.title} — ${site.name}`, post.summary),
      ...openGraphArticle({ ...page, published: post.date, modified: post.updated }),
      { name: "author", content: site.authorName },
    ],
    links: [{ rel: "canonical", href: page.url }],
    scripts: [
      jsonLd({
        "@context": "https://schema.org",
        "@graph": [
          ...IDENTITY,
          {
            "@type": "BlogPosting",
            "@id": `${page.url}#post`,
            headline: post.title,
            description: post.summary,
            datePublished: post.date,
            dateModified: post.updated ?? post.date,
            url: page.url,
            mainEntityOfPage: page.url,
            image: page.image.url,
            inLanguage: "en",
            isPartOf: { "@id": WEBSITE_ID },
            author: {
              "@type": "Person",
              "@id": PERSON_ID,
              name: site.authorName,
              url: pageUrl("/"),
            },
          },
        ],
      }),
    ],
  };
}

export const rootHead: NonNullable<RootRouteOptions["head"]> = () => {
  return {
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: site.name,
      },
      {
        name: "description",
        content: site.tagline,
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: globalCss,
      },
      // A build appends the components' StyleX CSS to global.css; the dev server serves it here.
      ...(import.meta.env.DEV ? [{ rel: "stylesheet", href: "/virtual:stylex.css" }] : []),
      {
        rel: "preload",
        href: "/fonts/archivo-latin.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      // Google's results take ICO or PNG, not SVG.
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      FEED_LINK,
    ],
  };
};
