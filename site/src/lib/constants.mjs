import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LIB_DIR = path.dirname(fileURLToPath(import.meta.url));

export const SITE_ROOT = path.resolve(LIB_DIR, '..', '..');
export const REPO_ROOT = path.resolve(SITE_ROOT, '..');
export const SKILLS_DIR = path.join(REPO_ROOT, 'skills');
export const SHARED_DIR = path.join(REPO_ROOT, 'shared');
export const SHARED_MANIFEST_PATH = path.join(SHARED_DIR, 'manifest.conf');
export const IDE_CONFIG_PATH = path.join(REPO_ROOT, 'scripts', 'lib', 'config.sh');
export const CONTRIBUTING_PATH = path.join(REPO_ROOT, 'CONTRIBUTING.md');
export const DIST_DIR = path.join(SITE_ROOT, 'dist');
export const ASSETS_SRC_DIR = path.join(SITE_ROOT, 'src', 'assets');

export const DEFAULT_BASE_PATH = '/agent-skills';
export const DEFAULT_SERVE_PORT = 4173;
export const GITHUB_REPO_URL = 'https://github.com/mcakar-dev/agent-skills';
export const SITE_ORIGIN = 'https://mcakar-dev.github.io';
export const GITHUB_PAGES_URL = `${SITE_ORIGIN}/agent-skills/`;
export const MAX_SKILL_LINES = 500;
export const DEPENDENCY_COUNT = 1;
export const SITE_TITLE = 'Agent Skills';
export const SITE_DESCRIPTION =
  'Reusable, validated AI agent workflows for Java, React, API integration, QA, Bash, and technical documentation across 8 IDEs and CLI coding agents.';

export const SUPPORT_DIRECTORIES = ['references', 'assets', 'scripts'];
export const IGNORED_FILENAMES = new Set(['.DS_Store']);

export const ALERT_TYPES = Object.freeze({
  NOTE: { className: 'note', label: 'Note' },
  TIP: { className: 'tip', label: 'Tip' },
  IMPORTANT: { className: 'important', label: 'Important' },
  WARNING: { className: 'warning', label: 'Warning' },
  CAUTION: { className: 'caution', label: 'Caution' }
});

export const FALLBACK_CATEGORY = Object.freeze({
  id: 'other',
  label: 'Additional Skills',
  shortLabel: 'Other',
  accent: '#64748b',
  description: 'Recently added skills automatically discovered from the skills/ directory.'
});

export const SKILL_CATEGORIES = Object.freeze([
  {
    id: 'java',
    label: 'Java & Spring Boot',
    shortLabel: 'Java',
    accent: '#c2410c',
    description: 'Clean Architecture generation, strict code review, and 100% delta-coverage unit tests.'
  },
  {
    id: 'react',
    label: 'React & TypeScript',
    shortLabel: 'React',
    accent: '#0284c7',
    description: 'Component and hook generation, frontend review audits, and accessible Testing Library suites.'
  },
  {
    id: 'api-qa',
    label: 'API & QA Automation',
    shortLabel: 'API & QA',
    accent: '#0d9488',
    description: 'Consumer integration guides and Postman Collection v2.1 suites with Ajv schema validation.'
  },
  {
    id: 'architecture-docs',
    label: 'Planning & Documentation',
    shortLabel: 'Architecture',
    accent: '#4f46e5',
    description: 'Vertical story slicing, Technical Design Documents, and technical Turkish translation.'
  },
  {
    id: 'devops-git',
    label: 'Shell & Git Workflow',
    shortLabel: 'Bash & Git',
    accent: '#15803d',
    description: 'Production-ready Bash scripting, ShellCheck-aligned reviews, and Conventional Commits.'
  },
  {
    id: 'content-meta',
    label: 'Content, Demos & Authoring',
    shortLabel: 'Content & Meta',
    accent: '#b45309',
    description: 'Animated sprint demos, Jekyll blog writing/reviewing, and open-spec skill authoring.'
  }
]);

export const SKILL_CATEGORY_MAP = Object.freeze({
  'java-code-generator': 'java',
  'java-code-reviewer': 'java',
  'java-unit-test-writer': 'java',
  'react-code-generator': 'react',
  'react-code-reviewer': 'react',
  'react-unit-test-writer': 'react',
  'api-integration-doc-generator': 'api-qa',
  'postman-collection-generator': 'api-qa',
  'story-splitter': 'architecture-docs',
  'document-generator': 'architecture-docs',
  'eng-to-tr-translator': 'architecture-docs',
  'bash-script-generator': 'devops-git',
  'bash-script-reviewer': 'devops-git',
  'commit-message-generator': 'devops-git',
  'demo-generator': 'content-meta',
  'blog-post-writer': 'content-meta',
  'blog-post-reviewer': 'content-meta',
  'skill-creator': 'content-meta'
});

export const IDE_DISPLAY_METADATA = Object.freeze({
  antigravity: { displayName: 'Antigravity / Antigravity IDE', aliases: ['antigravity-ide'] },
  gemini: { displayName: 'Gemini CLI', aliases: [] },
  cursor: { displayName: 'Cursor', aliases: [] },
  windsurf: { displayName: 'Windsurf', aliases: [] },
  vscode: { displayName: 'VS Code / Copilot', aliases: [] },
  claude: { displayName: 'Claude Code', aliases: [] },
  codex: { displayName: 'Codex CLI', aliases: [] },
  agents: { displayName: 'Generic (agents)', aliases: [] }
});

export function getCategoryById(categoryId) {
  return SKILL_CATEGORIES.find((category) => category.id === categoryId) ?? FALLBACK_CATEGORY;
}
