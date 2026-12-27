# @heywood.dev/seo

Source exports for building TanStack route head tags and serializing RSS and sitemaps.
Supply your own titles, article metadata, absolute URLs and feed dates. For example,
`renderSitemap([{ url: "https://example.com/", lastmod: "2026-01-01" }])` returns sitemap XML.
`jsonLd` accepts a schema.org object or `@graph` with its context and returns a script for a route head.

Run `vp test run` from this package.
