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

Google has too little usage data for Core Web Vitals. Verified crawler traffic was not measured.

## Google before this work

From the Search Console property the heywood.net.au account already had.

| Measure                                 | Value                                                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Indexed (report of 20 December 2026)    | 14 URLs, including both experiments and a stale `www.heywood.dev/`                              |
| Not indexed: 404                        | 9: `api.heywood.dev` and route names such as `/_home/writing` that Google read from the scripts |
| Not indexed: blocked by `robots.txt`    | 2: `inbox` and `seerr`, both private                                                            |
| Not indexed: crawled, not indexed       | 1, URL not checked                                                                              |
| Search, 17 November to 25 December 2026 | 6 clicks, 56 impressions, average position 13.4                                                 |
| Top queries by impressions              | "nokia 3310 emulator" 12 (2 clicks), "lachlan heywood" 6, "heywood" 6                           |

## Consoles, 27 December 2026 (UTC)

The hellotimber account owns the site in both consoles. The heywood.net.au account also keeps its
Google property. Leave these DNS records in place, or access lapses: both `google-site-verification`
TXT records, and the CNAME from `ce40ad2e5062604eab1e9243dcc5f57e` to `verify.bing.com`.

| Service               | Verified   | Sitemap               | Discovered                            | Indexed | Priority pages | Waiting on                   |
| --------------------- | ---------- | --------------------- | ------------------------------------- | ------- | -------------- | ---------------------------- |
| Google Search Console | yes        | accepted              | 11, before the experiments were added | 14      | not inspected  | nothing                      |
| Bing Webmaster Tools  | yes        | submitted, processing | unknown                               | unknown | not inspected  | Bing to process it           |
| IndexNow              | not set up | n/a                   | n/a                                   | n/a     | n/a            | a decision on how to send it |

Google's setting for generative AI in Search is "Include".

Check production and the consoles 2 days, 2 weeks and 4 weeks after this deploys. Both sitemaps
should then show 13 pages.
