import fs from 'node:fs';
import path from 'node:path';
import { normalizeBasePath } from './paths.mjs';

const ATTR_URL_PATTERN = /\b(?:href|src)="([^"]+)"/g;

function collectHtmlFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectHtmlFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      results.push(fullPath);
    }
  }
  return results.sort((a, b) => a.localeCompare(b));
}

function isInternalAbsoluteUrl(url, normalizedBase) {
  if (!url.startsWith('/') || url.startsWith('//')) {
    return false;
  }
  if (!normalizedBase) {
    return true;
  }
  return url === normalizedBase || url.startsWith(`${normalizedBase}/`);
}

function resolveDistTarget(distDir, url, normalizedBase) {
  const withoutHash = url.split('#')[0].split('?')[0];
  let relative = withoutHash;

  if (normalizedBase) {
    relative = relative === normalizedBase ? '' : relative.slice(normalizedBase.length);
  }

  const trimmed = relative.replace(/^\/+/, '');
  if (!trimmed) {
    return path.join(distDir, 'index.html');
  }

  const candidate = path.join(distDir, trimmed);
  if (relative.endsWith('/')) {
    return path.join(candidate, 'index.html');
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    return path.join(candidate, 'index.html');
  }

  return candidate;
}

export function verifyInternalLinks(distDir, basePath = '', options = {}) {
  const normalizedBase = normalizeBasePath(basePath);
  const htmlFiles = collectHtmlFiles(distDir);
  const brokenLinks = [];
  let checkedCount = 0;

  for (const htmlFile of htmlFiles) {
    const content = fs.readFileSync(htmlFile, 'utf8');
    const sourceRel = path.relative(distDir, htmlFile).split(path.sep).join('/');

    for (const match of content.matchAll(ATTR_URL_PATTERN)) {
      const url = match[1];
      if (!isInternalAbsoluteUrl(url, normalizedBase)) {
        continue;
      }

      checkedCount += 1;
      const targetPath = resolveDistTarget(distDir, url, normalizedBase);
      if (!fs.existsSync(targetPath)) {
        brokenLinks.push({ source: sourceRel, url });
      }
    }
  }

  if (options.throwOnError && brokenLinks.length > 0) {
    const details = brokenLinks
      .slice(0, 10)
      .map((item) => `  - ${item.source} -> ${item.url}`)
      .join('\n');
    throw new Error(`Found ${brokenLinks.length} broken internal link(s):\n${details}`);
  }

  return { pageCount: htmlFiles.length, checkedCount, brokenLinks };
}
