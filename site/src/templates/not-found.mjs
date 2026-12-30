import { escapeHtml } from '../lib/markdown.mjs';
import { withBasePath } from '../lib/paths.mjs';

export function renderNotFound({ basePath }) {
  return `<section class="hero">
  <div class="container hero__inner">
    <p class="hero__eyebrow">404 · Not Found</p>
    <h1 class="hero__title">Page not found.</h1>
    <p class="hero__subtitle">
      The page you requested does not exist or may have moved. Try searching with <code>⌘K</code> or jump back into the catalog.
    </p>

    <div class="hero__actions">
      <a class="btn btn--primary" href="${escapeHtml(withBasePath(basePath, '/'))}">Back to Overview</a>
      <a class="btn btn--secondary" href="${escapeHtml(withBasePath(basePath, '/skills/'))}">Browse Skills</a>
      <a class="btn btn--secondary" href="${escapeHtml(withBasePath(basePath, '/docs/getting-started/'))}">Read Docs</a>
      <button type="button" class="btn btn--secondary" data-search-open>Search ⌘K</button>
    </div>
  </div>
</section>`;
}
