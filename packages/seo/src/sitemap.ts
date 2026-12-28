import { escapeXml } from "./xml";

export interface SitemapEntry {
  url: string;
  /** The day the page's content last changed (`YYYY-MM-DD`); leave it out when unknown. */
  lastmod?: string;
}

export function renderSitemap(entries: readonly SitemapEntry[]): string {
  const urls = entries
    .map(({ url, lastmod }) => {
      const changed = lastmod === undefined ? "" : `<lastmod>${escapeXml(lastmod)}</lastmod>`;
      return `  <url><loc>${escapeXml(url)}</loc>${changed}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
