import { CLI_FLAGS_REFERENCE, DOCS_NAV, WORKSPACE_DIRECTORIES } from '../lib/docs-data.mjs';
import { escapeHtml, renderMarkdown } from '../lib/markdown.mjs';
import { withBasePath } from '../lib/paths.mjs';
import { renderDocsShell } from './docs-layout.mjs';

function getDocMeta(slug) {
  return DOCS_NAV.find((item) => item.slug === slug);
}

function renderGettingStarted({ basePath }) {
  const meta = getDocMeta('getting-started');
  const flagRows = CLI_FLAGS_REFERENCE.map(
    (item) => `<tr><td><code>${escapeHtml(item.flag)}</code></td><td>${escapeHtml(item.description)}</td></tr>`
  ).join('\n');

  const body = `
<h2>Prerequisites</h2>
<ul>
  <li>Git</li>
  <li>Bash 3.2+ (macOS / Linux)</li>
</ul>

<h2>Quick Install</h2>
${renderMarkdown(`\`\`\`bash
git clone https://github.com/mcakar-dev/agent-skills.git
cd agent-skills
./scripts/install-skills.sh
\`\`\``)}

<p>Running <code>install-skills.sh</code> with no arguments opens the guided 5-action wizard (Install, Remove, Full Install, List, Status) with step-by-step back navigation (<code>b</code>). To generate exact flag-based commands, use the <a href="${escapeHtml(withBasePath(basePath, '/#install'))}">interactive installer</a> on the overview page.</p>

<h2>Installer Flag Reference</h2>
<div class="table-wrap">
  <table>
    <thead><tr><th>Flag</th><th>Description</th></tr></thead>
    <tbody>${flagRows}</tbody>
  </table>
</div>

<h2>Local Validation &amp; Testing</h2>
${renderMarkdown(`\`\`\`bash
# Verify shared standards are in sync
bash scripts/sync-shared.sh --check

# Strict validation across all skills
bash scripts/validate-skills.sh

# Isolated installer & validator test suites
bash scripts/test_install_skills_interactive.sh
bash scripts/test_validate_and_sync.sh
\`\`\``)}
`;

  return renderDocsShell({
    activeSlug: meta.slug,
    title: meta.title,
    summary: meta.summary,
    basePath,
    contentHtml: body
  });
}

function renderIdesPage({ catalog, basePath }) {
  const meta = getDocMeta('ides');
  const rows = catalog.ides
    .map((ide) => {
      const alias =
        ide.aliases.length > 0 ? ` <span class="tag">alias: ${escapeHtml(ide.aliases.join(', '))}</span>` : '';
      return `<tr>
  <td><strong>${escapeHtml(ide.displayName)}</strong></td>
  <td><code>${escapeHtml(ide.id)}</code>${alias}</td>
  <td><code>${escapeHtml(ide.globalPath)}</code></td>
  <td><code>${escapeHtml(ide.projectPath)}</code></td>
</tr>`;
    })
    .join('\n');

  const body = `
<p>This matrix is parsed directly from <code>scripts/lib/config.sh</code> at build time so it never drifts from the shell installer.</p>

<div class="table-wrap">
  <table>
    <thead>
      <tr>
        <th>IDE</th>
        <th>Flag</th>
        <th>Global Path (--scope global)</th>
        <th>Project Path (--scope project)</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</div>

<h2>Global vs. Project Scope</h2>
<ul>
  <li><strong>Global (default):</strong> Installs into your <code>$HOME</code> directory so every repository can reuse the same skill set.</li>
  <li><strong>Project (<code>--scope project</code>):</strong> Installs inside the active repository folder so teams can version or scope specific workflows per repo.</li>
  <li><strong>Symlink mode (<code>--link</code>):</strong> Creates symbolic links pointing back to the cloned repo so pulling updates takes effect immediately.</li>
  <li><strong>Manifest safety:</strong> Managed skills are tracked in <code>.agent-skills-manifest</code> so updates and <code>--remove</code> never touch third-party skills.</li>
</ul>
`;

  return renderDocsShell({
    activeSlug: meta.slug,
    title: meta.title,
    summary: meta.summary,
    basePath,
    contentHtml: body
  });
}

function renderWorkspacePage({ basePath }) {
  const meta = getDocMeta('workspace');
  const tree = `<workspace_root>/ai/<ISSUE_KEY|local>/
├── document/      # Technical Design Documents & story breakdowns
├── sql/           # Optional DDL / DML / rollback & check scripts
├── review/        # Timestamped code, script & blog reviews
├── postman/       # Collection v2.1, env templates & PLAN.md
├── integration/   # Consumer-facing REST & async API guides
└── demo/          # 16:9 animated 3D diorama sprint reviews`;

  const itemsHtml = WORKSPACE_DIRECTORIES.map((dir) => {
    const producerLinks = dir.producers
      .map(
        (name) =>
          `<a class="tag" href="${escapeHtml(withBasePath(basePath, `/skills/${name}/`))}">${escapeHtml(name)}</a>`
      )
      .join('');
    const artifacts = dir.artifacts.map((file) => `<code>${escapeHtml(file)}</code>`).join(' · ');

    return `<div class="workspace-item">
  <div class="workspace-item__path">${escapeHtml(dir.path)}</div>
  <h3 class="workspace-item__title">${escapeHtml(dir.title)}</h3>
  <p class="workspace-item__desc">${escapeHtml(dir.description)}</p>
  <p style="font-size:0.78rem;margin:0 0 0.75rem;color:var(--text-muted);">${artifacts}</p>
  <div class="workspace-item__links">${producerLinks}</div>
</div>`;
  }).join('\n');

  const body = `
<p>Artifact-producing skills write under a predictable <code>ai/&lt;ISSUE_KEY|local&gt;/</code> root inside your active IDE workspace (or git repo root). Downstream skills automatically look up upstream files there without scanning unrelated tickets.</p>

${renderMarkdown(`\`\`\`text\n${tree}\n\`\`\``)}

<h2>Directory Breakdown</h2>
<div class="workspace-grid">
  ${itemsHtml}
</div>
`;

  return renderDocsShell({
    activeSlug: meta.slug,
    title: meta.title,
    summary: meta.summary,
    basePath,
    contentHtml: body
  });
}

function renderSharedStandardsPage({ catalog, basePath }) {
  const meta = getDocMeta('shared-standards');

  const indexRows = catalog.sharedStandards
    .map((std) => {
      const links = std.usedBySkills
        .map(
          (name) =>
            `<a href="${escapeHtml(withBasePath(basePath, `/skills/${name}/`))}"><code>${escapeHtml(name)}</code></a>`
        )
        .join(', ');
      return `<tr>
  <td><a href="#${escapeHtml(std.id)}"><strong>${escapeHtml(std.title)}</strong></a></td>
  <td><code>shared/${escapeHtml(std.filename)}</code></td>
  <td>${links}</td>
</tr>`;
    })
    .join('\n');

  const sectionsHtml = catalog.sharedStandards
    .map((std) => {
      const consumerPills = std.usedBySkills
        .map(
          (name) =>
            `<a class="tag tag--accent" href="${escapeHtml(withBasePath(basePath, `/skills/${name}/`))}">${escapeHtml(name)}</a>`
        )
        .join('');

      return `<section class="standard-section" id="${escapeHtml(std.id)}">
  <h2 style="border:none;margin:0 0 0.5rem;padding:0;">${escapeHtml(std.title)}</h2>
  <p style="margin:0 0 0.75rem;color:var(--text-muted);font-size:0.86rem;">Source: <code>shared/${escapeHtml(std.filename)}</code> · ${std.lineCount} lines</p>
  <div class="pill-group" style="margin-bottom:1.25rem;">${consumerPills}</div>
  ${renderMarkdown(std.markdown, { stripFirstH1: true })}
</section>`;
    })
    .join('\n');

  const body = `
<p>Cross-skill standards are maintained once under <code>shared/</code> and synchronized into skill <code>references/SHARED_*.md</code> files via <code>shared/manifest.conf</code>. Every skill stays self-contained even when installed individually with <code>--skills</code>.</p>

${renderMarkdown(`\`\`\`bash
# Propagate shared/ edits into mapped skills
./scripts/sync-shared.sh

# Verify zero drift before committing
./scripts/sync-shared.sh --check
\`\`\``)}

<div class="table-wrap">
  <table>
    <thead><tr><th>Standard</th><th>Source</th><th>Synced Skills</th></tr></thead>
    <tbody>${indexRows}</tbody>
  </table>
</div>

${sectionsHtml}
`;

  return renderDocsShell({
    activeSlug: meta.slug,
    title: meta.title,
    summary: meta.summary,
    basePath,
    contentHtml: body
  });
}

function renderContributingPage({ catalog, basePath }) {
  const meta = getDocMeta('contributing');
  const contentHtml = renderMarkdown(catalog.contributingMarkdown, { stripFirstH1: true });
  return renderDocsShell({
    activeSlug: meta.slug,
    title: meta.title,
    summary: meta.summary,
    basePath,
    contentHtml
  });
}

export function renderDocsPage(slug, { catalog, basePath }) {
  switch (slug) {
    case 'getting-started':
      return renderGettingStarted({ catalog, basePath });
    case 'ides':
      return renderIdesPage({ catalog, basePath });
    case 'workspace':
      return renderWorkspacePage({ catalog, basePath });
    case 'shared-standards':
      return renderSharedStandardsPage({ catalog, basePath });
    case 'contributing':
      return renderContributingPage({ catalog, basePath });
    default:
      throw new Error(`Unknown docs page slug: "${slug}".`);
  }
}
