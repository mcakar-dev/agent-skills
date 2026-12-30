import { escapeHtml } from '../lib/markdown.mjs';
import { withBasePath } from '../lib/paths.mjs';

export function renderSkillsIndex({ catalog, basePath }) {
  const { categories, skills } = catalog;
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));

  const pillsHtml = [
    `<button type="button" class="choice-pill is-active" data-catalog-filter="all" aria-pressed="true">All (${skills.length})</button>`,
    ...categories.map(
      (cat) =>
        `<button type="button" class="choice-pill" data-catalog-filter="${escapeHtml(cat.id)}" aria-pressed="false">${escapeHtml(cat.shortLabel)} (${cat.skills.length})</button>`
    )
  ].join('');

  const cardsHtml = skills
    .map((skill) => {
      const cat = categoryMap.get(skill.category);
      const searchBlob = [
        skill.name,
        skill.title,
        skill.description,
        skill.categoryLabel,
        skill.compatibility,
        ...skill.sharedStandards.map((std) => std.id)
      ].join(' ');

      return `<a class="skill-card" href="${escapeHtml(withBasePath(basePath, `/skills/${skill.name}/`))}" data-catalog-card data-category="${escapeHtml(skill.category)}" data-shared-count="${skill.sharedStandards.length}" data-search="${escapeHtml(searchBlob)}">
  <div class="skill-card__top">
    <span class="domain-dot" style="--dot-color: ${escapeHtml(cat?.accent || '#0f766e')}" aria-hidden="true"></span>
    <span>${escapeHtml(cat?.shortLabel || skill.category)}</span>
    ${skill.sharedStandards.length > 0 ? `<span class="tag tag--accent">${skill.sharedStandards.length} SSOT</span>` : ''}
  </div>
  <h2 class="skill-card__name">${escapeHtml(skill.name)}</h2>
  <p class="skill-card__desc">${escapeHtml(skill.description)}</p>
  <div class="skill-card__foot">
    <span>${skill.phases.length} phases · ${skill.lineCount} lines</span>
    <span>Read →</span>
  </div>
</a>`;
    })
    .join('\n');

  return `<section class="page-header">
  <div class="container">
    <p class="breadcrumb"><a href="${escapeHtml(withBasePath(basePath, '/'))}">Overview</a> / <span>Skills</span></p>
    <h1 class="page-header__title">Skills Catalog</h1>
    <p class="page-header__desc">Browse all ${skills.length} validated agent skills parsed directly from <code>skills/*/SKILL.md</code>. Filter by domain, search by keyword, or press <code>⌘K</code> anywhere.</p>
  </div>
</section>

<section class="container">
  <div class="catalog-toolbar">
    <div class="catalog-search-row">
      <input class="catalog-search" type="search" data-catalog-search placeholder="Filter skills by name, keyword, or standard..." aria-label="Filter skills">
      <div class="flag-row">
        <label class="flag-check">
          <input type="checkbox" data-catalog-shared-only>
          <span>Shared standards (SSOT) only</span>
        </label>
        <span class="tag" data-catalog-count>${skills.length} skills</span>
      </div>
    </div>

    <div class="pill-group" role="group" aria-label="Filter by domain">
      ${pillsHtml}
    </div>
  </div>

  <div class="catalog-grid">
    ${cardsHtml}
  </div>

  <div class="empty-state" data-catalog-empty hidden>
    No skills match your current filters. Try clearing the search query or selecting All.
  </div>
</section>`;
}
