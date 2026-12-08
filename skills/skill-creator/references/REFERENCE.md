# Agent Skills Specification Reference

Technical reference for authoring compliant Agent Skills (`agentskills.io`).

---

## YAML Frontmatter Fields

### Required Fields

| Field | Type | Constraints |
|-------|------|-------------|
| `name` | string | 1–64 chars, lowercase alphanumeric + single hyphens (`^[a-z0-9]+(-[a-z0-9]+)*$`), matches directory name |
| `description` | string | 1–1024 chars, non-empty, third person, states WHAT + WHEN, no raw XML tags |

### Optional Fields

| Field | Type | Constraints |
|-------|------|-------------|
| `license` | string | SPDX license identifier or bundled license file reference |
| `compatibility` | string | 1–500 chars, runtime/tool/network prerequisites |
| `metadata` | map | String key-value pairs (e.g., `author`, `version`) |
| `allowed-tools` | string | Space-delimited list of pre-approved tools (experimental) |

---

## Name & Triggering Rules

```text
Valid names:
  ^[a-z0-9]+(-[a-z0-9]+)*$
  ✓ java-code-reviewer
  ✓ commit-message-generator
  ✓ processing-pdfs

Invalid names:
  ✗ PDF-Processing     (uppercase)
  ✗ -pdf / pdf-        (leading/trailing hyphen)
  ✗ pdf--processing    (consecutive hyphens)
  ✗ my_skill           (underscore)
  ✗ claude-helper      (reserved word: anthropic / claude)
```

### Triggering Discipline (`description`)
- Include concrete keywords, file types, and user intents.
- Avoid vague descriptions (`Helps with files`) and over-broad triggers (`Use for any coding task`).
- Never include raw XML tags inside `description`.

---

## Directory Structure & Token Budget

```text
skill-name/
├── SKILL.md          # Required: frontmatter + concise workflow (<= 500 lines)
├── references/       # Optional: detailed docs loaded on demand
├── assets/           # Optional: templates and static resources
└── scripts/          # Optional: executable helper scripts
```

| Component | Budget | Loading Level |
|-----------|--------|---------------|
| Frontmatter (`name` + `description`) | ~100 tokens | Level 1 — Startup discovery |
| `SKILL.md` body | ≤ 500 lines (< 5000 tokens) | Level 2 — Skill activation |
| `references/`, `assets/`, `scripts/` | Variable | Level 3 — Loaded/executed on demand |

---

## Authoring Integrity Rules

1. **No Orphan Supporting Files:** Every file inside `references/`, `assets/`, or `scripts/` must be referenced from `SKILL.md` (directly or transitively).
2. **No Empty Directories & No Non-Standard Subdirectories:** Only create `references/`, `assets/`, `scripts/` when needed. Never keep `.DS_Store` files.
3. **Balanced Nested Fences:** When showing a Markdown document containing fenced code blocks, wrap the outer block with 4 backticks (```` ````markdown ````) instead of 3.
4. **Cross-Skill Standards (SSoT):** Place shared rules in `shared/` and distribute via `./scripts/sync-shared.sh` rather than duplicating diverging copies across skills.
5. **Open-Source Portability:** Keep instructions free of private rulesets, internal company/product identifiers, or personal usernames.

---

## Validation Commands

```bash
# Single skill check (frontmatter, lines, links, orphans, fences, hygiene, leaks, shared sync)
bash scripts/validate-skills.sh --skill <skill-name>

# Full repository check (also verifies README.md Available Skills catalog parity)
bash scripts/validate-skills.sh

# Official reference validator
skills-ref validate ./<skill-name>
```

When publishing a new skill in this repository, also update `README.md` (`Available Skills` and `Skill Chains`), wire any shared rules through `shared/manifest.conf`, and link upstream/downstream handoffs.

## External References

- [Agent Skills Specification](https://agentskills.io/specification)
- [Validation Library (`skills-ref`)](https://github.com/agentskills/agentskills/tree/main/skills-ref)
