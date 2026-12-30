# <img src="site/src/assets/logo.svg" alt="Agent Skills logo" width="30" height="30" align="absmiddle" /> Agent Skills

A collection of reusable AI agent skills for AI coding agents (IDEs & CLIs). Each skill defines a structured workflow — complete with phases, checklists, and examples — that guides the agent to produce production-ready output consistently.

> **Documentation & Interactive Installer:** [mcakar-dev.github.io/agent-skills](https://mcakar-dev.github.io/agent-skills/) — browse all skills, inspect composable chains, and build exact CLI install commands.

## Available Skills

| Skill | Description |
|-------|-------------|
| `api-integration-doc-generator` | Generates consumer-facing REST and async API integration guides in English, Turkish, or both with code-first contract verification, resilience guidelines, error catalogs, Confluence-ready Markdown, and static validation |
| `bash-script-generator` | Generates production-ready Bash scripts following TDD, Clean Code, SOLID, DRY, KISS, and YAGNI principles |
| `bash-script-reviewer` | Reviews shell scripts for Clean Code, SOLID, DRY, KISS, and YAGNI violations |
| `blog-post-writer` | Generates production-ready technical blog posts following Jekyll format |
| `blog-post-reviewer` | Reviews technical blog posts for OOP/SOLID violations, Clean Code, and technical accuracy |
| `commit-message-generator` | Generates conventional commit messages by analyzing staged git changes |
| `demo-generator` | Generates silent-first, voiceover-ready, zero-install 16:9 animated sprint review presentations (HTML/CSS/JS, 3D diorama visuals, optional narration splitter) for non-technical stakeholders |
| `document-generator` | Generates Technical Design Documents (TDD) in English and Turkish |
| `eng-to-tr-translator` | Translates English text to Turkish while preserving technical terms |
| `java-code-generator` | Generates Java code following TDD and Clean Architecture principles |
| `java-code-reviewer` | Reviews Java code for Clean Code, OOP, SOLID, and Design Pattern violations |
| `java-unit-test-writer` | Generates unit tests with 100% delta coverage following TDD practices |
| `postman-collection-generator` | Generates Postman Collection v2.1 API test suites with Ajv JSON Schema validation and secret-safe environment templates, and promotes scenarios into domain regression suites |
| `react-code-generator` | Generates React and TypeScript code following TDD, Clean Architecture, and SOLID principles |
| `react-code-reviewer` | Reviews React/TypeScript frontend code for security, hooks correctness, performance, and Clean Code violations |
| `react-unit-test-writer` | Generates React/TypeScript component, hook, and adapter tests using Vitest/Jest and React Testing Library |
| `skill-creator` | Creates new Agent Skills following the open specification |
| `story-splitter` | Splits requirements into INVEST-compliant user stories using vertical slicing |

## Output Structure

Skills that produce file artifacts write their output under a unified `ai/` directory in the workspace root (using `<ISSUE_KEY>` when tracked by Jira/GitHub, or `<slug>` / `local` otherwise):

```
<workspace_root>/ai/<ISSUE_KEY|local>/
├── document/          — Technical Design Documents (TR, ENG, or both), story breakdowns
│   ├── doc_<KEY>_ENG.md
│   ├── doc_<KEY>_TR.md
│   └── stories_<KEY>.md
├── sql/               — Optional companion DB scripts (only when TDD has DB changes)
│   ├── <KEY>.ddl / <KEY>.dml
│   ├── <KEY>_rollback.ddl / <KEY>_rollback.dml
│   └── <KEY>_pre_check.sql / <KEY>_post_check.sql
├── review/            — Code review reports, script review reports
│   └── review-<YYYY-MM-DD-HHmm>.md
├── postman/           — API test collections, secret-safe env templates, and test plans
│   ├── <Collection>.postman_collection.json
│   ├── <Service>.postman_environment.template.json
│   └── PLAN.md
├── integration/       — Consumer-facing API integration guides (TR, ENG, or both)
│   ├── <slug>-integration-guide_ENG.md
│   └── <slug>-integration-guide_TR.md
└── demo/              — Animated 16:9 sprint review presentations (silent-first, voiceover-ready, optional TR/EN toggle)
    ├── index.html
    ├── style.css
    ├── app.js
    ├── voiceover-script.md  — Ready-to-paste single-run TTS narration script & Style Instruction
    └── assets/        — Cohesive textless 3D diorama scene images (scene*.png) + optional audio/ with audio-manifest.js
```

> `<workspace_root>` is the active IDE workspace root folder if available; otherwise the active git repository root (`git rev-parse --show-toplevel`).

## Skill Chains

Skills are designed to be composed in sequence. Each skill's final phase references the next recommended skill:

```
story-splitter  ──►  document-generator  ──►  java-code-generator  ──►  java-code-reviewer  ──►  java-unit-test-writer  ──►  commit-message-generator
                                  │                                                                   │
                                  ├──►  react-code-generator  ──►  react-code-reviewer  ──►  react-unit-test-writer  ──►  commit-message-generator
                                  │                                                                   │
                                  ├──►  api-integration-doc-generator  ◄──────────────────────────────┤
                                  │                 │                                                 │
                                  │                 ▼                                                 │
                                  ├──►  postman-collection-generator  ───────────────────────────────┴──►  commit-message-generator
                                  │
                                  └──►  demo-generator

bash-script-generator  ──►  bash-script-reviewer  ──►  commit-message-generator

blog-post-writer  ──►  blog-post-reviewer
```

| Trigger | Skill | Produces | Next Skill |
|---------|-------|---------|-----------|
| Large requirement | `story-splitter` | `stories_<KEY>.md` | `document-generator` |
| Jira/GitHub issue or slug | `document-generator` | `doc_<KEY>_TR.md` / `_ENG.md` (`TR`, `ENG`, or `TR+ENG`) | `java-code-generator` / `react-code-generator` / `bash-script-generator` / `api-integration-doc-generator` / `postman-collection-generator` / `demo-generator` |
| API integration guide requested | `api-integration-doc-generator` | `<slug>-integration-guide_ENG.md` / `_TR.md` (`TR`, `ENG`, or `TR+ENG`) | `postman-collection-generator` / `commit-message-generator` |
| TDD document ready (Java) | `java-code-generator` | Source + test files | `java-code-reviewer` |
| Code changes staged (Java) | `java-code-reviewer` | `review-<timestamp>.md` | `java-unit-test-writer` |
| Java unit tests & coverage green | `java-unit-test-writer` | `*Test.java` + coverage | `commit-message-generator` (or `api-integration-doc-generator` / `postman-collection-generator` for APIs) |
| API / Postman test suite requested | `postman-collection-generator` | `*.postman_collection.json`, `*.postman_environment.template.json`, `PLAN.md` | `commit-message-generator` (or `api-integration-doc-generator` if consumer docs are also needed) |
| React feature / TDD ready | `react-code-generator` | Components, hooks, adapters + tests | `react-code-reviewer` |
| React code changes staged | `react-code-reviewer` | `review-<timestamp>.md` | `react-unit-test-writer` |
| React unit tests & coverage green | `react-unit-test-writer` | `*.test.tsx` / `*.test.ts` + coverage | `commit-message-generator` |
| Shell script requested | `bash-script-generator` | `<script>.sh` + tests | `bash-script-reviewer` |
| Script changes staged | `bash-script-reviewer` | `review-<timestamp>.md` | `commit-message-generator` |
| Sprint review approaching | `demo-generator` | `index.html`, `style.css`, `app.js`, `voiceover-script.md`, `assets/*.png`, optional `assets/audio/` (`TR`, `ENG`, or `TR+ENG` toggle) | — |
| Blog post requested | `blog-post-writer` | `_posts/<YYYY-MM-DD>-<slug>.md` | `blog-post-reviewer` |

## Supported IDEs & CLIs

| IDE | Flag Name | Global Path (`--scope global`, default) | Project Path (`--scope project`) |
|-----|-----------|-----------------------------------------|----------------------------------|
| **Antigravity / Antigravity IDE** | `antigravity` (alias: `antigravity-ide`) | `~/.gemini/config/skills/` | `.agents/skills/` |
| **Gemini CLI** | `gemini` | `~/.gemini/skills/` | `.gemini/skills/` |
| **Cursor** | `cursor` | `~/.cursor/skills/` | `.cursor/skills/` |
| **Windsurf** | `windsurf` | `~/.codeium/windsurf/skills/` | `.windsurf/skills/` |
| **VS Code / Copilot** | `vscode` | `~/.copilot/skills/` | `.github/skills/` |
| **Claude Code** | `claude` | `~/.claude/skills/` | `.claude/skills/` |
| **Codex CLI** | `codex` | `~/.codex/skills/` | `.codex/skills/` |
| **Generic (agents)** | `agents` | `~/.agents/skills/` | `.agents/skills/` |

## Installation

### Prerequisites

- Git
- Bash 3.2+ (macOS / Linux)

### Quick Start

```bash
# Clone the repository
git clone https://github.com/mcakar-dev/agent-skills.git
cd agent-skills

# Make the installer executable
chmod +x scripts/install-skills.sh

# Launch the interactive wizard (no flags needed)
./scripts/install-skills.sh

# Or use flags directly
./scripts/install-skills.sh --ide antigravity

# Install to ALL supported IDEs at once
./scripts/install-skills.sh --full-install
```

### Installer Reference

> Interactive mode provides a 5-action wizard (Install, Remove, Full Install, List, and Show installation status) with step-by-step back navigation (`b`).

| Command | Description |
|---------|-------------|
| *(no args)* | Launch interactive wizard — guided step-by-step setup |
| `--interactive` | Explicitly launch the interactive wizard |
| `--ide <name>` | Install skills to a specific IDE (incremental — skips existing) |
| `--remove --ide <name>` | Remove managed skills tracked via `.agent-skills-manifest` from a target IDE (preserves third-party skills; optionally filter with `--skills` and `--scope`) |
| `--full-install` | Install skills to all supported IDEs (deduplicates shared target directories) |
| `--status [--ide <name>]` | Show installation status (`up-to-date`, `outdated`, `symlink`, `broken-symlink`, `not installed`) across all IDEs or a specific IDE |
| `--scope <global\|project>` | Target global `$HOME` directory (`global`, default) or current workspace directory (`project`) |
| `--skills <names>` | Comma-separated list of skills to install or remove (default: all managed skills) |
| `--force` | Overwrite existing skills instead of skipping |
| `--link` | Create symbolic links instead of copying (ideal for development) |
| `--dry-run` | Preview changes without modifying the filesystem |
| `--list` | List all available skills |
| `--help` | Show full usage information |

### Examples

```bash
# Interactive wizard — walks you through everything
./scripts/install-skills.sh

# Install missing skills to Cursor
./scripts/install-skills.sh --ide cursor

# Install specific skills into current project's Claude folder
./scripts/install-skills.sh --ide claude --scope project --skills java-code-reviewer,commit-message-generator

# Force reinstall all skills to Windsurf
./scripts/install-skills.sh --ide windsurf --force

# Install specific skills to VS Code
./scripts/install-skills.sh --ide vscode --skills java-code-reviewer,commit-message-generator

# Install to all IDEs with symlinks (picks up changes immediately)
./scripts/install-skills.sh --full-install --link

# Preview a full installation
./scripts/install-skills.sh --full-install --dry-run

# Check installation status across all IDEs or a specific IDE
./scripts/install-skills.sh --status
./scripts/install-skills.sh --status --ide cursor

# Remove a specific managed skill from Cursor (preserves third-party skills)
./scripts/install-skills.sh --remove --ide cursor --skills commit-message-generator

# Remove all managed skills from Claude
./scripts/install-skills.sh --remove --ide claude

# Force reinstall all skills to all supported IDEs
./scripts/install-skills.sh --full-install --force
```

### Validation & Testing

Run the automated skill validator, shared standards sync check, and isolated test suites (tests execute against temporary directories without modifying user files):

```bash
# Verify shared standards are in sync
bash scripts/sync-shared.sh --check

# Validate all skills (frontmatter, line budget, links, orphans, fences, hygiene, README parity)
bash scripts/validate-skills.sh

# Run isolated installer and validator test suites
bash scripts/test_install_skills_interactive.sh
bash scripts/test_validate_and_sync.sh
```

GitHub Actions CI (`.github/workflows/ci.yml`) runs `bash -n`, `shellcheck`, `sync-shared.sh --check`, `validate-skills.sh`, and both test suites across Ubuntu and macOS.

To test, build, or preview the static documentation site locally (Node.js 22+):

```bash
npm --prefix site test && npm --prefix site run build && npm --prefix site run serve
```

## Shared Standards

Cross-skill standards are maintained as a Single Source of Truth under `shared/` and distributed to skill `references/SHARED_*.md` files via `shared/manifest.conf` so every skill remains self-contained even when installed individually with `--skills`:

```bash
# Sync shared/ standards into mapped skill references/
./scripts/sync-shared.sh

# Verify there is no drift between shared/ and skills/
./scripts/sync-shared.sh --check
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for skill authoring rules, shared standards workflow, and the pre-PR verification checklist.

## Skill Structure

Every skill is a directory inside `skills/` containing a `SKILL.md` file:

```
skills/your-skill-name/
├── SKILL.md          # Required: YAML frontmatter + workflow instructions
├── references/       # Optional: detailed docs and checklists
└── assets/           # Optional: templates and examples
```

`SKILL.md` frontmatter:

```yaml
---
name: your-skill-name
description: What it does. Use when [activation triggers].
---
```

## License

[MIT](LICENSE)
