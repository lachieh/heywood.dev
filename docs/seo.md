# Search baseline

What search needs from this site, what holds it in place, and the last measurements.

## How it works

- `website/src/features/seo/public-pages.ts` lists every public page. The sitemap and the share
  images come from it. A new section, experiment or published post joins it by itself.
- `website/src/features/seo/site.ts` builds every page's head: title, description, canonical link,
  Open Graph tags and one JSON-LD graph. Experiment subpages name the experiment as canonical.
- `website/public/og/` holds the share images, drawn in the 3310's fonts from each page's title.
  After adding a page or changing a title, run `mise exec -- vp run website#share-images` and
  commit the result. A test fails while an image is missing or out of date.
- `website/public/_headers` keeps `heywood-dev.pages.dev` out of search.
- The Portfolio workflow fails when a built page lacks a canonical URL from the sitemap or its share
  image.

## Production before this work, 27 December 2026 (UTC)

| Check                                     | Result                            |
| ----------------------------------------- | --------------------------------- |
| Public pages                              | 13                                |
| In the sitemap                            | 11: both experiments were missing |
| Pages with a canonical link               | 1 (the post)                      |
| Pages with a share image                  | 0                                 |
| `WebSite` structured data                 | none                              |
| `noindex` on a public page                | none                              |
| HTTP, `www`, trailing slash, unknown path | 301, 301, 308, 404                |

Core Web Vitals and verified crawler traffic were not measured.

## Consoles, 27 December 2026 (UTC)

| Service               | Verified                                  | Sitemap | Discovered | Indexed | Priority pages | Waiting on                                 |
| --------------------- | ----------------------------------------- | ------- | ---------- | ------- | -------------- | ------------------------------------------ |
| Google Search Console | TXT record in DNS, owning account unknown | unknown | unknown    | unknown | unknown        | Lachlan to sign in with the owning account |
| Bing Webmaster Tools  | unknown                                   | unknown | unknown    | unknown | unknown        | Lachlan to choose the account              |
| IndexNow              | not set up                                | n/a     | n/a        | n/a     | n/a            | the consoles first                         |

Check production and the consoles 2 days, 2 weeks and 4 weeks after this deploys.
