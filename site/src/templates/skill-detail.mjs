import { GITHUB_REPO_URL, MAX_SKILL_LINES } from '../lib/constants.mjs';
import { escapeHtml, renderMarkdown } from '../lib/markdown.mjs';
import { withBasePath } from '../lib/paths.mjs';

function findRelatedHandoffs(skillName, workflows) {
  const upstream = new Set();
  const downstream = new Set();
  const chains = [];

  for (const wf of workflows) {
    const indexes = [];
    wf.steps.forEach((step, idx) => {
      if (step.skill === skillName) indexes.push(idx);
    });
    if (indexes.length === 0) continue;
    chains.push(wf);

    for (const idx of indexes) {
      if (idx > 0) upstream.add(wf.steps[idx - 1].skill);
      if (idx < wf.steps.length - 1) downstream.add(wf.steps[idx + 1].skill);
    }
  }

  return {
    upstream: [...upstream].sort((a, b) => a.localeCompare(b)),
    downstream: [...downstream].sort((a, b) => a.localeCompare(b)),
    chains
  };
}

function renderSupportFileGroup(skillName, label, files) {
  if (!files || files.length === 0) return '';
  const items = files
    .map(
      (file) =>
        `<li><a href="${escapeHtml(`${GITHUB_REPO_URL}/blob/main/skills/${skillName}/${file}`)}" target="_blank" rel="noopener noreferrer">${escapeHtml(file)}</a></li>`
    )
    .join('');

  return `<div class="aside-group">
  <p class="aside-group__title">${escapeHtml(label)} (${files.length})</p>
  <ul class="aside-list">${items}</ul>
</div>`;
}

export function renderSkillDetail({ skill, catalog, basePath }) {
  const installMd = `\`\`\`bash\n./scripts/install-skills.sh --ide antigravity --skills ${skill.name}\n\`\`\``;
  const installHtml = renderMarkdown(installMd);
  const bodyHtml = renderMarkdown(skill.bodyMarkdown, {
    stripFirstH1: true,
    linkBaseUrl: `${GITHUB_REPO_URL}/blob/main/skills/${skill.name}`
  });
  const githubSourceUrl = `${GITHUB_REPO_URL}/blob/main/skills/${skill.name}/SKILL.md`;
  const { upstream, downstream, chains } = findRelatedHandoffs(skill.name, catalog.workflows);

  const handoffPills = [
    ...upstream.map(
      (name) =>
        `<a class="tag" href="${escapeHtml(withBasePath(basePath, `/skills/${name}/`))}">← ${escapeHtml(name)}</a>`
    ),
    ...downstream.map(
      (name) =>
        `<a class="tag tag--accent" href="${escapeHtml(withBasePath(basePath, `/skills/${name}/`))}">${escapeHtml(name)} →</a>`
    )
  ].join('');

  const standardsAside =
    skill.sharedStandards.length > 0
      ? `<div class="aside-group">
  <p class="aside-group__title">Shared Standards</p>
  <ul class="aside-list">
    ${skill.sharedStandards
      .map(
        (std) =>
          `<li><a href="${escapeHtml(withBasePath(basePath, `/docs/shared-standards/#${std.id}`))}">${escapeHtml(std.id)}</a></li>`
      )
      .join('')}
  </ul>
</div>`
      : '';

  const chainsAside =
    chains.length > 0
      ? `<div class="aside-group">
  <p class="aside-group__title">Skill Chains</p>
  <ul class="aside-list">
    ${chains
      .map((wf) => `<li><a href="${escapeHtml(withBasePath(basePath, '/#chains'))}">${escapeHtml(wf.label)}</a></li>`)
      .join('')}
  </ul>
</div>`
      : '';

  return `<section class="page-header">
  <div class="container">
    <p class="breadcrumb">
      <a href="${escapeHtml(withBasePath(basePath, '/'))}">Overview</a> /
      <a href="${escapeHtml(withBasePath(basePath, '/skills/'))}">Skills</a> /
      <span>${escapeHtml(skill.name)}</span>
    </p>
    <div class="chain-readout__header">
      <h1 class="page-header__title">${escapeHtml(skill.title)}</h1>
      <span class="tag">${escapeHtml(skill.categoryLabel)}</span>
    </div>
    <p class="page-header__desc">${escapeHtml(skill.description)}</p>
  </div>
</section>

<section class="container detail-layout">
  <article>
    <div class="detail-install">
      ${installHtml}
    </div>

    ${
      handoffPills
        ? `<div class="detail-handoffs" aria-label="Related skill handoffs">${handoffPills}</div>`
        : ''
    }

    <div class="prose">
      ${bodyHtml}
    </div>
  </article>

  <aside class="detail-aside" aria-label="Skill metadata">
    <div class="aside-group">
      <p class="aside-group__title">Skill Metadata</p>
      <div class="aside-kv"><span>ID</span><strong>${escapeHtml(skill.name)}</strong></div>
      <div class="aside-kv"><span>Line Budget</span><strong>${skill.lineCount} / ${MAX_SKILL_LINES}</strong></div>
      <div class="aside-kv"><span>Phases</span><strong>${skill.phases.length}</strong></div>
      ${skill.metadata?.version ? `<div class="aside-kv"><span>Version</span><strong>${escapeHtml(skill.metadata.version)}</strong></div>` : ''}
      ${skill.compatibility ? `<p style="margin:0.65rem 0 0;color:var(--text-muted);font-size:0.8rem;">${escapeHtml(skill.compatibility)}</p>` : ''}
    </div>

    ${chainsAside}
    ${standardsAside}
    ${renderSupportFileGroup(skill.name, 'References', skill.supportFiles.references)}
    ${renderSupportFileGroup(skill.name, 'Assets', skill.supportFiles.assets)}
    ${renderSupportFileGroup(skill.name, 'Scripts', skill.supportFiles.scripts)}

    <div class="aside-group">
      <a class="btn btn--secondary btn--sm" href="${escapeHtml(githubSourceUrl)}" target="_blank" rel="noopener noreferrer" style="width:100%;">View SKILL.md on GitHub</a>
    </div>
  </aside>
</section>`;
}
