import { withBasePath } from './paths.mjs';

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildCanonicalUrl(siteOrigin, basePath, pagePath = '/') {
  const origin = String(siteOrigin || '').replace(/\/+$/, '');
  return `${origin}${withBasePath(basePath, pagePath)}`;
}

export function buildSitemapXml(pagePaths, siteOrigin, basePath) {
  const uniqueUrls = [
    ...new Set(pagePaths.map((pagePath) => buildCanonicalUrl(siteOrigin, basePath, pagePath)))
  ].sort((a, b) => a.localeCompare(b));

  const urlNodes = uniqueUrls.map((url) => `  <url>\n    <loc>${escapeXml(url)}</loc>\n  </url>`).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>\n`;
}

export function buildRobotsTxt(siteOrigin, basePath) {
  const sitemapUrl = buildCanonicalUrl(siteOrigin, basePath, '/sitemap.xml');
  return `User-agent: *\nAllow: /\n\nSitemap: ${sitemapUrl}\n`;
}
