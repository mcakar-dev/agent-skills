export const DOCS_NAV = Object.freeze([
  {
    slug: 'getting-started',
    title: 'Getting Started',
    summary: 'Prerequisites, interactive 5-action wizard, CLI flag reference, and local verification checks.'
  },
  {
    slug: 'ides',
    title: 'Supported IDEs & CLIs',
    summary: 'Global and project-scoped installation directories for all 8 supported IDEs and CLI coding agents.'
  },
  {
    slug: 'workspace',
    title: 'Workspace Output (ai/)',
    summary: 'Unified ai/<ISSUE_KEY|local>/ directory contract shared across artifact-producing skills.'
  },
  {
    slug: 'shared-standards',
    title: 'Shared Standards (SSOT)',
    summary: 'Canonical engineering rules maintained in shared/ and synced into skill references.'
  },
  {
    slug: 'contributing',
    title: 'Contributing & Authoring',
    summary: 'Open-spec authoring rules, 500-line token budget, shared sync workflow, and pre-PR checks.'
  }
]);

export const CLI_FLAGS_REFERENCE = Object.freeze([
  { flag: '(no args)', description: 'Launch the guided 5-action interactive wizard.' },
  { flag: '--interactive', description: 'Explicitly launch interactive mode.' },
  { flag: '--ide <name>', description: 'Install skills into a specific IDE (skips existing skills incrementally).' },
  { flag: '--remove --ide <name>', description: 'Remove managed skills tracked in .agent-skills-manifest while preserving third-party skills.' },
  { flag: '--full-install', description: 'Install skills into all supported IDEs (deduplicates shared directories).' },
  { flag: '--status [--ide <name>]', description: 'Report installation status (up-to-date, outdated, symlink, broken-symlink, not installed).' },
  { flag: '--scope <global|project>', description: 'Target $HOME directories (default) or workspace-local directories.' },
  { flag: '--skills <names>', description: 'Comma-separated list of skills to install or remove.' },
  { flag: '--force', description: 'Overwrite existing managed skill directories.' },
  { flag: '--link', description: 'Create symlinks instead of copying (picks up repo updates immediately).' },
  { flag: '--dry-run', description: 'Preview filesystem actions without modifying any files.' },
  { flag: '--list', description: 'List all available skills.' },
  { flag: '--help', description: 'Display complete usage instructions.' }
]);

export const WORKSPACE_DIRECTORIES = Object.freeze([
  {
    path: 'document/',
    title: 'Technical Design & Planning',
    description: 'Bilingual or single-language Technical Design Documents and vertical story slices.',
    artifacts: ['doc_<KEY>_ENG.md', 'doc_<KEY>_TR.md', 'stories_<KEY>.md'],
    producers: ['document-generator', 'story-splitter']
  },
  {
    path: 'sql/',
    title: 'Companion Database Scripts',
    description: 'Optional DDL, DML, rollback, and pre/post verification SQL generated alongside TDDs with DB changes.',
    artifacts: ['<KEY>.ddl / <KEY>.dml', '<KEY>_rollback.ddl / .dml', '<KEY>_pre_check.sql / _post_check.sql'],
    producers: ['document-generator']
  },
  {
    path: 'review/',
    title: 'Review & Audit Reports',
    description: 'Timestamped, severity-tiered code, shell script, and technical blog post review reports.',
    artifacts: ['review-<YYYY-MM-DD-HHmm>.md'],
    producers: ['java-code-reviewer', 'react-code-reviewer', 'bash-script-reviewer', 'blog-post-reviewer']
  },
  {
    path: 'postman/',
    title: 'API Test Suites & Contracts',
    description: 'Postman Collection v2.1 suites with Ajv JSON Schema assertions, secret-safe env templates, and test plans.',
    artifacts: ['<Collection>.postman_collection.json', '<Service>.postman_environment.template.json', 'PLAN.md'],
    producers: ['postman-collection-generator']
  },
  {
    path: 'integration/',
    title: 'Consumer API Guides',
    description: 'Partner- and consumer-facing REST and async API integration guides ready for Confluence.',
    artifacts: ['<slug>-integration-guide_ENG.md', '<slug>-integration-guide_TR.md'],
    producers: ['api-integration-doc-generator']
  },
  {
    path: 'demo/',
    title: 'Animated Sprint Demos',
    description: 'Silent-first, voiceover-ready 16:9 3D diorama presentations with optional narration splitting.',
    artifacts: ['index.html, style.css, app.js', 'voiceover-script.md', 'assets/*.png + optional audio/'],
    producers: ['demo-generator']
  }
]);
