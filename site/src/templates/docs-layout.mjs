import { DOCS_NAV } from '../lib/docs-data.mjs';
import { escapeHtml } from '../lib/markdown.mjs';
import { withBasePath } from '../lib/paths.mjs';

export function renderDocsShell({ activeSlug, title, summary, basePath, contentHtml }) {
  const currentIndex = DOCS_NAV.findIndex((item) => item.slug === activeSlug);
  const prevDoc = currentIndex > 0 ? DOCS_NAV[currentIndex - 1] : null;
  const nextDoc =
    currentIndex >= 0 && currentIndex < DOCS_NAV.length - 1 ? DOCS_NAV[currentIndex + 1] : null;

  const sidebarLinks = DOCS_NAV.map(
    (item) =>
      `<a class="docs-sidebar__link${item.slug === activeSlug ? ' is-active' : ''}" href="${escapeHtml(withBasePath(basePath, `/docs/${item.slug}/`))}">${escapeHtml(item.title)}</a>`
  ).join('\n');

  const pagerHtml =
    prevDoc || nextDoc
      ? `<nav class="docs-pager" aria-label="Documentation pagination">
  ${
    prevDoc
      ? `<a class="pager-link" href="${escapeHtml(withBasePath(basePath, `/docs/${prevDoc.slug}/`))}"><span class="pager-link__label">← Previous</span><span class="pager-link__title">${escapeHtml(prevDoc.title)}</span></a>`
      : '<div></div>'
  }
  ${
    nextDoc
      ? `<a class="pager-link pager-link--next" href="${escapeHtml(withBasePath(basePath, `/docs/${nextDoc.slug}/`))}"><span class="pager-link__label">Next →</span><span class="pager-link__title">${escapeHtml(nextDoc.title)}</span></a>`
      : '<div></div>'
  }
</nav>`
      : '';

  return `<section class="page-header">
  <div class="container">
    <p class="breadcrumb">
      <a href="${escapeHtml(withBasePath(basePath, '/'))}">Overview</a> /
      <a href="${escapeHtml(withBasePath(basePath, '/docs/getting-started/'))}">Docs</a> /
      <span>${escapeHtml(title)}</span>
    </p>
    <h1 class="page-header__title">${escapeHtml(title)}</h1>
    <p class="page-header__desc">${escapeHtml(summary)}</p>
  </div>
</section>

<div class="container docs-shell">
  <aside class="docs-sidebar" aria-label="Documentation navigation">
    <p class="docs-sidebar__title">Documentation</p>
    <nav class="docs-sidebar__nav">
      ${sidebarLinks}
    </nav>
  </aside>

  <article class="prose">
    ${contentHtml}
    ${pagerHtml}
  </article>
</div>`;
}
