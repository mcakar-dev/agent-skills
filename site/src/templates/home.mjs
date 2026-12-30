import { buildInstallCommand } from '../lib/command-builder.mjs';
import { DOCS_NAV } from '../lib/docs-data.mjs';
import { escapeHtml } from '../lib/markdown.mjs';
import { withBasePath } from '../lib/paths.mjs';

function renderChainSection(catalog, basePath) {
  const { workflows } = catalog;
  const initialWorkflow = workflows[0];

  const tabsHtml = workflows
    .map(
      (wf, index) =>
        `<button type="button" class="chain-tab${index === 0 ? ' is-active' : ''}" role="tab" aria-selected="${index === 0}" data-chain-tab="${escapeHtml(wf.id)}">${escapeHtml(wf.shortLabel)}</button>`
    )
    .join('\n');

  const rowsHtml = initialWorkflow.steps
    .map(
      (step, index) => `<a class="chain-row" href="${escapeHtml(withBasePath(basePath, `/skills/${step.skill}/`))}">
  <span class="chain-row__num">${String(index + 1).padStart(2, '0')}</span>
  <span class="chain-row__stage">${escapeHtml(step.stage || `Step ${index + 1}`)}</span>
  <code class="chain-row__skill">${escapeHtml(step.skill)}</code>
  <span class="chain-row__out">${escapeHtml(step.outcome || step.produces)}</span>
  <span class="chain-row__arrow" aria-hidden="true">→</span>
</a>`
    )
    .join('\n');

  return `<section class="home-section" id="chains">
  <div class="container">
    <div class="section-intro">
      <div>
        <h2 class="section-intro__title">Composable Skill Chains</h2>
        <p class="section-intro__desc">Pick a delivery scenario to see every step, artifact, and handoff at a glance. Click any row to read the full skill guide.</p>
      </div>
      <a class="text-link" href="${escapeHtml(withBasePath(basePath, '/docs/workspace/'))}">Output layout contract →</a>
    </div>

    <div data-chain-visualizer>
      <div class="chain-toolbar">
        <div class="chain-tabs" role="tablist" aria-label="Skill chains">
          ${tabsHtml}
        </div>
        <button type="button" class="btn btn--secondary btn--sm" data-load-chain>Install this chain</button>
      </div>

      <p class="chain-summary" data-chain-summary>${escapeHtml(initialWorkflow.summary)}</p>

      <div class="chain-list">
        <div class="chain-list__head" aria-hidden="true">
          <span>Step</span>
          <span>Stage</span>
          <span>Skill</span>
          <span>Outcome</span>
          <span></span>
        </div>
        <div data-chain-rows>
          ${rowsHtml}
        </div>
      </div>
    </div>
  </div>
</section>`;
}

function renderInstallerSection(catalog, basePath) {
  const { ides, skills, categories } = catalog;
  const defaultIde = ides[0]?.id || 'antigravity';
  const allSkillNames = skills.map((skill) => skill.name);
  const initialCmd = buildInstallCommand({
    action: 'install',
    ide: defaultIde,
    scope: 'global',
    selectedSkills: allSkillNames,
    allSkillCount: allSkillNames.length,
    flags: { link: false, force: false, dryRun: false },
    includeClone: false,
    ides
  });

  const idePillsHtml = ides
    .map(
      (ide, index) =>
        `<button type="button" class="choice-pill choice-pill--mono${index === 0 ? ' is-active' : ''}" data-builder-ide="${escapeHtml(ide.id)}" aria-pressed="${index === 0}">${escapeHtml(ide.id)}</button>`
    )
    .join('');

  const actionPillsHtml = [
    ['install', 'Install'],
    ['full-install', 'Full Install'],
    ['status', 'Status'],
    ['remove', 'Remove'],
    ['interactive', 'Wizard']
  ]
    .map(
      ([id, label]) =>
        `<button type="button" class="choice-pill${id === 'install' ? ' is-active' : ''}" data-builder-action="${id}" aria-pressed="${id === 'install'}">${label}</button>`
    )
    .join('');

  const presetBtnsHtml = [
    `<button type="button" class="mini-preset" data-builder-preset="all">All (${skills.length})</button>`,
    `<button type="button" class="mini-preset" data-builder-preset="clear">Clear</button>`,
    ...categories.map(
      (cat) =>
        `<button type="button" class="mini-preset" data-builder-preset="${escapeHtml(cat.id)}">${escapeHtml(cat.shortLabel)}</button>`
    )
  ].join('');

  const skillItemsHtml = skills
    .map(
      (skill) =>
        `<label class="skill-subset-item"><input type="checkbox" data-builder-skill="${escapeHtml(skill.name)}" checked><span>${escapeHtml(skill.name)}</span></label>`
    )
    .join('\n');

  return `<section class="home-section home-section--bordered" id="install">
  <div class="container">
    <div class="section-intro">
      <div>
        <h2 class="section-intro__title">Install in One Command</h2>
        <p class="section-intro__desc">Pick your action, IDE, scope, mode, and flags. Expand the skill list only when installing a subset.</p>
      </div>
      <a class="text-link" href="${escapeHtml(withBasePath(basePath, '/docs/ides/'))}">View IDE &amp; CLI paths →</a>
    </div>

    <div class="builder-shell" data-install-builder>
      <div class="builder-basic">
        <div class="builder-field" data-group-ide>
          <span class="builder-label">Target IDE</span>
          <div class="pill-group" role="group" aria-label="Target IDE">
            ${idePillsHtml}
          </div>
        </div>

        <div class="builder-row">
          <div class="builder-field">
            <span class="builder-label">Action</span>
            <div class="pill-group" role="group" aria-label="Installer action">
              ${actionPillsHtml}
            </div>
          </div>

          <div class="builder-field" data-group-scope>
            <span class="builder-label">Scope</span>
            <div class="pill-group" role="group" aria-label="Installation scope">
              <button type="button" class="choice-pill is-active" data-builder-scope="global" aria-pressed="true">Global</button>
              <button type="button" class="choice-pill" data-builder-scope="project" aria-pressed="false">Project</button>
            </div>
          </div>

          <div class="builder-field" data-group-mode>
            <span class="builder-label">Mode</span>
            <div class="pill-group" role="group" aria-label="Installation mode">
              <button type="button" class="choice-pill is-active" data-builder-mode="copy" aria-pressed="true">Copy</button>
              <button type="button" class="choice-pill" data-builder-mode="link" aria-pressed="false">Symlink (--link)</button>
            </div>
          </div>
        </div>

        <div class="builder-field">
          <span class="builder-label">Flags</span>
          <div class="flag-row">
            <label class="flag-check"><input type="checkbox" data-builder-flag="force"><span><code>--force</code> Overwrite existing</span></label>
            <label class="flag-check"><input type="checkbox" data-builder-flag="dryRun"><span><code>--dry-run</code> Preview changes</span></label>
            <label class="flag-check"><input type="checkbox" data-builder-clone><span>Include <code>git clone</code></span></label>
          </div>
        </div>
      </div>

      <div class="builder-output" aria-live="polite">
        <div class="builder-output__meta">
          <div class="builder-output__meta-left">
            <span class="builder-shell-tag">bash</span>
            <span class="builder-output__target" data-builder-target>${escapeHtml(initialCmd.targetPath)}</span>
          </div>
          <div class="builder-output__meta-right">
            <span data-builder-count>All ${skills.length} skills</span>
            <button type="button" class="builder-reset-link" data-builder-reset>Reset</button>
          </div>
        </div>
        <div class="builder-cmd-box">
          <pre class="builder-output__pre"><code data-builder-command data-raw-command="${escapeHtml(initialCmd.fullCommand)}">${initialCmd.fullCommand
            .split('\n')
            .map((line) => `<span class="cmd-line">${escapeHtml(line)}</span>`)
            .join('')}</code></pre>
          <button type="button" class="dark-btn dark-btn--copy" data-builder-copy>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            <span data-copy-label>Copy</span>
          </button>
        </div>
        <p class="builder-summary-note" data-builder-summary>${escapeHtml(initialCmd.summaryPoints.slice(0, 2).join(' · '))}</p>
      </div>

      <details class="builder-advanced" data-builder-advanced>
        <summary>
          <span>Select specific skills</span>
          <svg class="builder-advanced__chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 9l6 6 6-6"></path>
          </svg>
        </summary>
        <div class="builder-advanced__body">
          <div class="builder-field" data-group-skills>
            <div class="skill-subset-header">
              <span class="builder-label">Skill subset</span>
              <div class="mini-presets">${presetBtnsHtml}</div>
            </div>
            <div class="skill-subset-grid">
              ${skillItemsHtml}
            </div>
          </div>
        </div>
      </details>
    </div>
  </div>
</section>`;
}

function renderDomainIndexSection(catalog, basePath) {
  const { categories, stats } = catalog;
  const colsHtml = categories
    .map((cat) => {
      const linksHtml = cat.skills
        .map(
          (skill) =>
            `<li><a href="${escapeHtml(withBasePath(basePath, `/skills/${skill.name}/`))}"><span class="domain-links__name">${escapeHtml(skill.name)}</span><span class="domain-links__meta">${skill.phases.length}p</span></a></li>`
        )
        .join('');

      return `<div>
  <div class="domain-col__head">
    <span class="domain-dot" style="--dot-color: ${escapeHtml(cat.accent)}" aria-hidden="true"></span>
    <h3 class="domain-col__title">${escapeHtml(cat.label)}</h3>
    <span class="domain-col__count">${cat.skills.length}</span>
  </div>
  <ul class="domain-links">${linksHtml}</ul>
</div>`;
    })
    .join('\n');

  const docLinksHtml = DOCS_NAV.map(
    (doc) => `<a href="${escapeHtml(withBasePath(basePath, `/docs/${doc.slug}/`))}">${escapeHtml(doc.title)}</a>`
  ).join('');

  return `<section class="home-section home-section--bordered" id="skills-index">
  <div class="container">
    <div class="section-intro">
      <div>
        <h2 class="section-intro__title">All ${stats.skillCount} Skills by Domain</h2>
        <p class="section-intro__desc">Open any skill to read its complete workflow, references, shared standards, and handoffs.</p>
      </div>
      <a class="text-link" href="${escapeHtml(withBasePath(basePath, '/skills/'))}">Browse searchable catalog →</a>
    </div>

    <div class="domain-index">
      ${colsHtml}
    </div>

    <div class="docs-strip">
      <strong>Documentation</strong>
      <div class="docs-strip__links">
        ${docLinksHtml}
      </div>
    </div>
  </div>
</section>`;
}

function serializeWorkbenchData(catalog, basePath) {
  const payload = {
    basePath,
    categories: catalog.categories.map((cat) => ({
      id: cat.id,
      shortLabel: cat.shortLabel,
      skills: cat.skills.map((skill) => skill.name)
    })),
    skills: catalog.skills.map((skill) => ({
      name: skill.name
    })),
    ides: catalog.ides.map((ide) => ({
      id: ide.id,
      globalPath: ide.globalPath,
      projectPath: ide.projectPath
    })),
    workflows: catalog.workflows
  };

  return JSON.stringify(payload).replace(/<\//g, '<\\/');
}

function selectQuickIdes(ides) {
  const preferred = ['antigravity', 'cursor', 'claude', 'vscode'];
  const known = new Set(ides.map((ide) => ide.id));
  const selected = preferred.filter((id) => known.has(id));

  for (const ide of ides) {
    if (selected.length >= 4) break;
    if (!selected.includes(ide.id)) {
      selected.push(ide.id);
    }
  }

  return selected;
}

export function renderHome({ catalog, basePath = '' }) {
  const { stats, ides } = catalog;
  const quickIdes = selectQuickIdes(ides);
  const firstQuickIde = quickIdes[0] || ides[0]?.id || 'antigravity';

  const quickTabsHtml = [
    ...quickIdes.map(
      (ide, idx) =>
        `<button type="button" class="quick-tab${idx === 0 ? ' is-active' : ''}" role="tab" aria-selected="${idx === 0}" data-quick-ide="${escapeHtml(ide)}">${escapeHtml(ide)}</button>`
    ),
    `<button type="button" class="quick-tab" role="tab" aria-selected="false" data-quick-ide="all">all (--link)</button>`,
    `<button type="button" class="quick-tab" role="tab" aria-selected="false" data-quick-ide="all-force">all (--force)</button>`
  ].join('');

  return `<section class="hero">
  <div class="container hero__inner">
    <p class="hero__eyebrow"><span class="hero__dot" aria-hidden="true"></span>Built by mcakar-dev · Open Agent Skills Spec</p>
    <h1 class="hero__title">Structured workflows for AI coding agents.</h1>
    <p class="hero__subtitle">
      ${stats.skillCount} validated, composable skills for planning, architecture, Java, React, API docs, Postman QA, and Bash — synced into ${stats.ideCount} IDEs &amp; CLI agents with zero bloat.
    </p>

    <div class="hero__actions">
      <a class="btn btn--primary" href="${escapeHtml(withBasePath(basePath, '/skills/'))}">Browse Skills</a>
      <a class="btn btn--secondary" href="${escapeHtml(withBasePath(basePath, '/docs/getting-started/'))}">Read Docs</a>
    </div>

    <div class="quick-bar">
      <div class="quick-bar__top">
        <div class="quick-bar__tabs" role="tablist" aria-label="Quick install IDE">
          ${quickTabsHtml}
        </div>
        <a class="quick-bar__customize" href="#install">Customize ↓</a>
      </div>
      <div class="quick-bar__cmd">
        <pre class="quick-bar__code"><span class="quick-bar__prompt" aria-hidden="true">$</span><code data-quick-code>./scripts/install-skills.sh --ide ${escapeHtml(firstQuickIde)}</code></pre>
        <button type="button" class="copy-btn" data-quick-copy>Copy</button>
      </div>
    </div>

    <p class="hero__stats">
      <span><strong>${stats.skillCount}</strong> skills</span>
      <span><strong>${stats.workflowCount}</strong> chains</span>
      <span><strong>${stats.ideCount}</strong> IDEs &amp; CLIs</span>
      <span><strong>${stats.sharedStandardCount}</strong> shared standards</span>
      <span><strong>≤ 500</strong> lines per SKILL.md</span>
    </p>
  </div>
</section>

${renderChainSection(catalog, basePath)}
${renderInstallerSection(catalog, basePath)}
${renderDomainIndexSection(catalog, basePath)}

<script id="workbench-data" type="application/json">${serializeWorkbenchData(catalog, basePath)}</script>`;
}
