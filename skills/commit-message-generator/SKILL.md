---
name: commit-message-generator
description: Generates conventional commit messages by analyzing staged git changes. Use when the user asks to generate a commit message, wants to commit changes, or mentions conventional commits.
compatibility: Requires git
---

# Commit Message Generator

## When to use this skill

Activate when the user wants to:
- Generate a commit message for staged changes
- Follow Conventional Commits specification
- Create semantic commit messages
- Prepare a commit with proper type and scope

## Workflow

Copy this checklist and track progress:
```
Commit Message Generation Progress:
- [ ] Phase 0: Staged Scope Extraction
- [ ] Phase 1: Issue Key Extraction (Optional)
- [ ] Phase 2: Change Analysis
- [ ] Phase 3: Clarification (if needed)
- [ ] Phase 4: Message Generation
- [ ] Phase 5: User Confirmation
```

---

## Phase 0: Staged Scope Extraction

### Fetch staged changes

```bash
git diff --staged --name-only
```

**Decision tree:**
- **IF empty:** STOP immediately. Output: `"No staged changes found. Stage your changes with 'git add' first."`
- **IF files found:** Retrieve filtered diff using git pathspecs so lockfiles and build artifacts never flood context:

```bash
git diff --staged -- . \
  ':!target/' ':!build/' ':!.gradle/' ':!node_modules/' ':!dist/' \
  ':!.idea/' ':!.vscode/' ':!.settings/' \
  ':!*.generated.java' ':!*_.java' \
  ':!package-lock.json' ':!yarn.lock' ':!pnpm-lock.yaml'
```

---

## Phase 1: Issue Key Extraction (Optional)

### Get branch name

```bash
git rev-parse --abbrev-ref HEAD
```

### Extract issue key

Search branch name (unless output is `HEAD`, indicating detached HEAD state) and user prompt for:
- **Jira:** `[A-Z]+-[0-9]+` (e.g., `ABC-1234`, `EIN-567`)
- **GitHub:** `#[0-9]+` or `issue-[0-9]+` (e.g., `#123`, `issue-456`)

**Decision tree:**
- **IF key found:** Store for optional `Refs: <ISSUE_KEY>` footer.
- **IF detached `HEAD` or no key found:** Ask once if there is an issue key to reference (allow skipping when the repository/change has no ticket):
  ```
  No issue key found in branch name.
  Provide a Jira/GitHub issue key (e.g., ABC-1234 or #123), or reply "none" to omit:
  ```

---

## Phase 2: Change Analysis

Analyze the diff to determine:

| Factor | How to detect |
|--------|---------------|
| **Type** | New feature = `feat`, Bug fixes = `fix`, Tests = `test`, Docs = `docs`, CI = `ci` |
| **Scope** | Most changed module/package/component |
| **Breaking** | Method signature changes, removed public APIs, renamed classes |
| **Complexity** | Single-purpose change vs multiple concerns |

### Type detection rules

| Pattern | Type |
|---------|------|
| New feature/functionality | `feat` |
| Bug fix, error correction | `fix` |
| Documentation only | `docs` |
| Formatting, whitespace | `style` |
| Code restructure (no behavior change) | `refactor` |
| Performance improvement | `perf` |
| Adding/modifying tests | `test` |
| Build system, dependencies | `build` |
| CI/CD configuration | `ci` |
| Maintenance, chores | `chore` |
| Reverting previous commit | `revert` |

---

## Phase 3: Clarification

> **STRICT RULE:** Do NOT guess. If any of the following is unclear, ask the user directly.

Ask user when:
- Type is ambiguous (e.g., fix + refactor in same change)
- Scope is unclear (multiple components affected equally)
- Cannot determine if change is breaking
- Business context is needed for description
- Multiple unrelated changes detected (suggest splitting)

---

## Phase 4: Message Generation

Follow [references/CONVENTIONAL-COMMITS.md](references/CONVENTIONAL-COMMITS.md) and template [assets/commit-template.md](assets/commit-template.md).

### Message format

```
<type>[optional scope]: <description>

[optional body]

[Refs: <ISSUE_KEY> — include when an issue key is present]
[optional additional footer(s)]
```

### Rules

1. **Type:** Lowercase noun from type list
2. **Scope:** Optional, in parentheses: `feat(parser):`
3. **Description:** Imperative mood, lowercase start, no period at end, max 72 chars
4. **Body:** Blank line after description, explain *what* and *why*
5. **Issue Ref:** Include `Refs: <ISSUE_KEY>` when an issue key was found/provided; omit when none applies
6. **Footer:** `BREAKING CHANGE:`, `Closes:`, etc.

### Breaking changes & SemVer

| Type | SemVer Impact |
|------|---------------|
| `fix` | PATCH |
| `feat` | MINOR |
| `BREAKING CHANGE` / `!` | MAJOR |

---

## Phase 5: User Confirmation

Present generated message:

```
Generated Commit Message:

---
<generated message here>
---

Options:
1. Use this message (I will run `git commit`)
2. Edit (provide your changes)
3. Regenerate with different type/scope
```

**On approval:** Always commit using a single-quoted heredoc so backticks or `$` in commit messages are NEVER interpreted by the shell:

```bash
git commit -F - <<'EOF'
<generated message here>
EOF
```

---

## Examples

### Simple feature
```
feat(auth): add password reset endpoint
```

### Bug fix with Jira ref
```
fix(parser): handle empty arrays correctly

Refs: EIN-567
```

### Breaking change with GitHub ref
```
feat(api)!: change response format for user endpoint

BREAKING CHANGE: Response now returns `data` wrapper object.
Old clients expecting direct array will break.

Refs: #123
```

### Multi-file refactor without issue key
```
refactor(service): extract validation logic to separate class

Move input validation from UserService to UserValidator.
This improves testability and follows SRP.
```
