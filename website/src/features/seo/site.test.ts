import { describe, expect, it, vi } from "vite-plus/test";
import { experiments } from "../experiments/route";
import { ROUTED_SECTIONS } from "../sections/sections";
import { POSTS } from "../writing/posts";
import { PUBLIC_PAGES, renderSiteSitemap } from "./public-pages";
import { experimentHead, homeHead, postHead, sectionHead } from "./site";

vi.mock("virtual:local-game-packages", () => ({ default: [] }));

type Head = ReturnType<typeof homeHead> | ReturnType<typeof postHead>;

const HEADS: readonly (readonly [string, Head])[] = [
  ["/", homeHead()],
  ...ROUTED_SECTIONS.map((section) => [section.route, sectionHead(section)] as const),
  ...Array.from(
    experiments,
    ([slug, experiment]) => [`/experiments/${slug}`, experimentHead(slug, experiment)] as const,
  ),
  ...POSTS.map((post) => [`/writing/${post.slug}`, postHead(post)] as const),
];

const titleOf = (head: Head) =>
  head.meta.flatMap((tag) => (tag && "title" in tag ? tag.title : []));
const metaOf = (head: Head, key: string) =>
  head.meta.flatMap((tag) =>
    tag && (("property" in tag && tag.property === key) || ("name" in tag && tag.name === key))
      ? tag.content
      : [],
  );
const graphOf = (head: Head): Record<string, unknown>[] =>
  JSON.parse(head.scripts[0]!.children)["@graph"];

describe("public pages", () => {
  it("are the homepage, its sections in menu order, the experiments and the posts", () => {
    expect(PUBLIC_PAGES.map(({ path }) => path)).toEqual([
      "/",
      "/about",
      "/writing",
      "/experiments",
      "/contact",
      "/contact/chat",
      "/games",
      "/games/snake",
      "/games/2048",
      "/experiments/website-2017",
      "/experiments/nokia-emulator",
      ...POSTS.map((post) => `/writing/${post.slug}`),
    ]);
  });

  it("are each in the sitemap once, by canonical URL, with only the posts dated", () => {
    const locations = [...renderSiteSitemap().matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
    const canonicals = HEADS.map(([, head]) => head.links[0]!.href);
    expect(new Set(locations)).toEqual(new Set(canonicals));
    expect(locations).toHaveLength(canonicals.length);
    expect(renderSiteSitemap().match(/<lastmod>/g)).toHaveLength(POSTS.length);
  });

  it("have their own titles and descriptions", () => {
    for (const read of [titleOf, (head: Head) => metaOf(head, "description")]) {
      const values = HEADS.flatMap(([, head]) => read(head));
      expect(values).toHaveLength(HEADS.length);
      expect(new Set(values).size).toBe(HEADS.length);
    }
  });
});

describe.each(HEADS)("the head of %s", (path, head) => {
  const url = `https://heywood.dev${path}`;

  it("names itself as canonical and is indexable", () => {
    expect(head.links.filter(({ rel }) => rel === "canonical")).toEqual([
      { rel: "canonical", href: url },
    ]);
    expect(metaOf(head, "og:url")).toEqual([url]);
    expect(metaOf(head, "robots")).toEqual([]);
  });

  it("has a large share card with an absolute image", () => {
    expect(metaOf(head, "twitter:card")).toEqual(["summary_large_image"]);
    expect(metaOf(head, "og:image")[0]).toMatch(/^https:\/\/heywood\.dev\/og\/[a-z0-9-]+\.png$/);
  });

  it("describes the page, the site and its author in one graph", () => {
    const graph = graphOf(head);
    const ids = graph.map((record) => record["@id"]);
    expect(ids.slice(0, 2)).toEqual([
      "https://heywood.dev/#person",
      "https://heywood.dev/#website",
    ]);
    expect(graph).toHaveLength(3);
    expect(graph[2]).toMatchObject({ url, isPartOf: { "@id": "https://heywood.dev/#website" } });
  });
});

it("puts the site's name in the title", () => {
  expect(titleOf(homeHead())).toEqual(["heywood.dev — Lachlan Heywood"]);
});
