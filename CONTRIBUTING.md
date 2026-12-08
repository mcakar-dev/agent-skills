# Contributing to Agent Skills

Thank you for contributing! Every skill and script in this repository must follow the open Agent Skills specification and pass automated validation.

---

## 1. Skill Authoring Rules

Every skill lives under `skills/<skill-name>/`:

```
skills/<skill-name>/
├── SKILL.md          # Required: YAML frontmatter + concise workflow (<= 500 lines)
├── references/       # Optional: detailed checklists, patterns, examples
├── assets/           # Optional: templates and static resources
└── scripts/          # Optional: executable helper scripts
```

### Mandatory Requirements

1. **Frontmatter (`SKILL.md`):**
   - `name` must match the directory name, use lowercase letters/numbers/single hyphens (`^[a-z0-9]+(-[a-z0-9]+)*$`), be ≤ 64 characters, and not contain reserved words (`anthropic`, `claude`).
   - `description` must be non-empty, ≤ 1024 characters, and state both **what** the skill does and **when** to activate it (in third person).
2. **Token Budget:** Keep `SKILL.md` at or under **500 lines**. Move large checklists, templates, and examples into `references/` or `assets/`.
3. **Progressive Disclosure:**
   - Every file in `references/`, `assets/`, and `scripts/` must be referenced from `SKILL.md` (directly or transitively) so no orphan files exist.
   - Use relative forward-slash paths (`references/CHECKLIST.md`) and avoid broken links.
   - Keep directory structure clean: only `references/`, `assets/`, and `scripts/` subdirectories are allowed, with no empty directories and no `.DS_Store` files.
4. **Markdown Fences:** Balance all code fences. When nesting fenced code blocks inside a Markdown snippet, use a longer outer fence (e.g., 4 backticks ```` ````markdown ```` around 3 backticks ```` ```java ````).
5. **Open-Source Portability:** Never hardcode private rulesets, internal organization/product names, or personal usernames inside skill instructions.

---

## 2. Shared Standards Workflow (Single Source of Truth)

Cross-skill standards live in `shared/` and are mapped in `shared/manifest.conf`:

- `shared/java-testing-standards.md`
- `shared/java-coding-standards.md`
- `shared/react-coding-standards.md`
- `shared/react-testing-standards.md`
- `shared/bash-standards.md`
- `shared/turkish-technical-terms.md`

**Never edit generated `references/SHARED_*.md` files directly.** Instead:

1. Edit the canonical source file in `shared/`.
2. Run the synchronizer to update all mapped skills:
   ```bash
   ./scripts/sync-shared.sh
   ```
3. Verify zero drift before committing:
   ```bash
   ./scripts/sync-shared.sh --check
   ```

---

## 3. New Skill Integration Checklist

After creating a skill under `skills/<skill-name>/`, complete all repository integration steps before opening a pull request:

1. **Author via `skill-creator`:** Follow `skills/skill-creator/SKILL.md` (and optionally scaffold with `bash skills/skill-creator/scripts/scaffold.sh <skill-name> --output ./skills ...`).
2. **Wire Shared Standards (if applicable):** If the domain shares standards across skills, add or update the canonical file in `shared/`, map it in `shared/manifest.conf`, link `references/SHARED_*.md` from `SKILL.md`, and run `./scripts/sync-shared.sh`.
3. **Update `README.md` Catalog & Chains:**
   - Add `<skill-name>` in alphabetical order to the `## Available Skills` table (enforced automatically by `validate-skills.sh` `[README]` check).
   - Add `<skill-name>` to the `## Skill Chains` diagram and trigger table if it participates in a multi-skill workflow.
4. **Update Upstream / Downstream Handoffs:** Update `Next Skill` / `Action Triggers` links in related skills (for example, `document-generator`, reviewers, or test writers) so the chain stays bi-directionally connected.
5. **Test Helper Scripts (if `scripts/` added):** Keep any skill shell scripts Bash 3.2+ compatible and `shellcheck -x` clean, and add test cases to `scripts/test_validate_and_sync.sh` (CI automatically discovers `skills/*/scripts/*.sh`).
6. **Run Full Verification:** Execute every command in Section 4 below and ensure zero warnings or errors.

---

## 4. Local Verification Checklist

Run all checks locally before opening a pull request:

```bash
# 1. Bash syntax check (repo scripts and skill helper scripts)
bash -n scripts/*.sh scripts/lib/*.sh skills/*/scripts/*.sh

# 2. ShellCheck (recommended if installed)
shellcheck -x scripts/*.sh scripts/lib/*.sh skills/*/scripts/*.sh

# 3. Verify shared standards sync
bash scripts/sync-shared.sh --check

# 4. Validate all skills (frontmatter, lines, hygiene, links, orphans, fences, leaks, sync, README parity)
bash scripts/validate-skills.sh

# 5. Run isolated test suites
bash scripts/test_install_skills_interactive.sh
bash scripts/test_validate_and_sync.sh
```

---

## 5. Commit Convention

Use [Conventional Commits](https://www.conventionalcommits.org/):
- `feat(<scope>): ...` for new skills or features
- `fix(<scope>): ...` for bug fixes
- `docs(<scope>): ...` for documentation updates
- `refactor(<scope>): ...` for restructuring without behavior changes
- `test(<scope>): ...` for test additions or updates
- `ci(<scope>): ...` for CI/CD workflow changes
