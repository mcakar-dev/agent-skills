---
name: skill-creator
description: Creates new Agent Skills for AI coding agents following the open specification. Use when the user wants to create a new skill, scaffold a skill directory, write SKILL.md files, or validate skill authoring best practices.
compatibility: Requires Bash 3.2+ for optional scaffolding script
metadata:
  version: "2.0"
---

# Creating Agent Skills

## When to use this skill

Activate when the user wants to:
- Create a new skill from scratch
- Scaffold a skill directory structure
- Write or improve `SKILL.md` files
- Add scripts, references, or assets to existing skills
- Validate skill structure, frontmatter, links, and naming conventions

## Skill creation workflow

Copy this checklist and track progress:
```
Skill Creation Progress:
- [ ] Step 1: Gather requirements
- [ ] Step 2: Define name and description
- [ ] Step 3: Create directory structure
- [ ] Step 4: Write SKILL.md content
- [ ] Step 5: Add supporting files (if needed)
- [ ] Step 6: Validate and review
```

---

## Step 1: Gather requirements

Ask the user (do not guess unclear intent):
1. **What problem does this skill solve?**
2. **What triggers should activate this skill?** (keywords, file types, actions)
3. **What outputs or artifacts should it produce?**
4. **Does it need scripts, templates, or reference docs?**

---

## Step 2: Define name and description

### Naming rules

| Rule | Example |
|------|---------|
| Lowercase alphanumeric + single hyphens | `java-code-reviewer` or `pdf-processing` |
| Matches parent directory name | `skills/my-skill/SKILL.md` → `name: my-skill` |
| Consistent repository convention | Prefer `noun-agent` (`*-generator`, `*-reviewer`) or `gerund` (`*-ing`) consistently |
| Max 64 characters | Keep concise |
| No consecutive, leading, or trailing hyphens | `skill--name`, `-skill` invalid |
| No reserved words | Never include `anthropic` or `claude` |

### Description rules (Discovery Trigger)

Agents discover skills by reading ONLY `name` and `description` at startup. Follow these rules:
- **1–1024 characters**, non-empty, written in **third person** (never `"I"` or `"you"`).
- **State both WHAT and WHEN:** `[Action verb] [what it does]. Use when [specific triggers/contexts].`
- **No XML tags** (`<tag>` / `</tag>`) inside `description`.
- **Precision balance:** Avoid vague descriptions (under-triggering) or overly broad claims (over-triggering).

```yaml
description: Generates unit tests for Java code following TDD practices. Use when the user asks for tests, mentions coverage, or works with test files.
```

---

## Step 3: Create directory structure

Only create subdirectories that actually hold files (never leave empty `assets/` or `scripts/` directories). Only `references/`, `assets/`, and `scripts/` are standard subdirectories.

### Use the scaffold script (recommended)

Use [scripts/scaffold.sh](scripts/scaffold.sh):

```bash
# Minimal skill (SKILL.md only) — defaults to ./skills if present, else current directory
bash scripts/scaffold.sh my-new-skill

# Explicit output directory with specific supporting directories
bash scripts/scaffold.sh my-new-skill --output ./skills --with-references --with-assets

# Full structure (references + assets + executable helper script)
bash scripts/scaffold.sh my-new-skill --output ./skills --full
```

### Canonical layouts

```
# Minimal
skill-name/
└── SKILL.md

# Standard
skill-name/
├── SKILL.md              # Required: main instructions (<= 500 lines)
├── references/           # Optional: detailed docs loaded on demand
└── assets/               # Optional: templates and static resources

# Full (with executable utilities)
skill-name/
├── SKILL.md
├── references/
├── scripts/
└── assets/
```

---

## Step 4: Write SKILL.md content

### Required & optional frontmatter

```yaml
---
name: skill-name
description: What it does. Use when specific triggers occur.
license: MIT                              # Optional
compatibility: Requires git, Bash 3.2+    # Optional (max 500 chars)
metadata:                                 # Optional key-value strings
  author: team-name
  version: "1.0"
allowed-tools: Bash Read                  # Optional (experimental)
---
```

### Body structure template

See [assets/skill-template.md](assets/skill-template.md) for the reusable body skeleton.

Recommended sections:
1. **When to use this skill** — Clear activation triggers
2. **Workflow** — Numbered phases/steps with a progress checklist
3. **Quick reference** — Common commands or severity tables
4. **Examples** — Concrete input/output demonstrations
5. **References / Supporting Files** — Direct relative links to `references/`, `assets/`, `scripts/`

### Writing guidelines

| Do | Don't |
|----|-------|
| Keep `SKILL.md` concise (≤ 500 lines, < 5000 tokens) | Over-explain basics the agent already knows |
| Use progressive disclosure via `references/` | Duplicate cross-skill rules inline (use `shared/` SSoT if available) |
| Wrap nested triple-backtick blocks in 4-backtick fences (```` ````markdown ````) | Nest ```` ``` ```` inside ```` ``` ```` |
| Use forward slashes and relative paths (`references/GUIDE.md`) | Use Windows paths or `../` escapes |
| Keep instructions open-source portable | Hardcode private rulesets, internal org names, or personal usernames |

---

## Step 5: Add supporting files

See [references/REFERENCE.md](references/REFERENCE.md) for the complete specification and [references/EXAMPLES.md](references/EXAMPLES.md) for multi-pattern skill examples.

- **`references/`**: On-demand checklists, patterns, domain rules (linked directly from `SKILL.md` so zero orphan files exist). When multiple skills share standards, store the canonical file in `shared/` and sync into `references/SHARED_*.md`.
- **`assets/`**: Output templates and static schemas (must be referenced from `SKILL.md` or another referenced doc).
- **`scripts/`**: Self-contained CLI utilities with explicit error handling, strict mode (`set -euo pipefail` for Bash), and documented dependencies.

---

## Step 6: Validate and review

### Validation checklist

**Frontmatter & Discovery:**
- [ ] `name` matches directory name, regex `^[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 64 chars, no `anthropic`/`claude`
- [ ] `description` explains WHAT and WHEN in third person, ≤ 1024 chars, no XML tags

**Content & Progressive Disclosure:**
- [ ] `SKILL.md` ≤ 500 lines
- [ ] All code fences balanced; nested fences use longer outer fences (```` ```` ````)
- [ ] All relative links resolve cleanly; zero orphan files in `references/`, `assets/`, `scripts/`
- [ ] No empty directories, no `.DS_Store`, no non-standard subdirectories
- [ ] No private/internal leaks (private global rulesets, internal product/organization names, or personal usernames)

**Automated Validation & Smoke Check:**

```bash
# Validate the new skill cleanly in isolation
bash scripts/validate-skills.sh --skill <skill-name>

# Run full repository validation (includes [SYNC] and [README] catalog parity)
bash scripts/validate-skills.sh

# Or run the Agent Skills reference validator
skills-ref validate ./<skill-name>
```

**Repository Integration Checklist (when adding a skill to this repository):**
- [ ] Added `<skill-name>` alphabetically to `README.md` (`## Available Skills` + `## Skill Chains` if chained)
- [ ] Synced any cross-skill standards via `shared/manifest.conf` and `bash scripts/sync-shared.sh` (never edited `references/SHARED_*.md` directly)
- [ ] Updated upstream/downstream skill `Next Skill` handoff references where applicable
- [ ] Added Bash 3.2-compatible test cases in `scripts/test_validate_and_sync.sh` if `scripts/` utilities were created

Test activation with 2–3 realistic user prompts (should-trigger and should-not-trigger) to confirm crisp discovery before publishing.

---

## Example: Minimal Skill

````markdown
---
name: formatting-markdown
description: Formats and lints Markdown files. Use when the user mentions markdown formatting, linting .md files, or documentation cleanup.
compatibility: Requires Node.js (npx prettier, markdownlint)
---

# Formatting Markdown

## Quick start

Format a file:
```bash
npx prettier --write "**/*.md"
```

Lint for issues:
```bash
npx markdownlint "**/*.md"
```

## Common fixes

| Issue | Fix |
|-------|-----|
| Inconsistent headings | Use ATX style (`#`) |
| Long lines | Wrap at 80 characters |
| Missing blank lines | Add blank lines before/after headings |
````
