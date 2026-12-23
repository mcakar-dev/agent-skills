---
name: bash-script-reviewer
description: Reviews shell scripts for Clean Code, SOLID, DRY, KISS, and YAGNI violations. Use when the user requests script review, mentions bash/shell code quality, or wants to fix script issues.
compatibility: Requires git; bash and shellcheck recommended
---

# Script Review

## When to use this skill

Activate when the user wants to:
- Review shell scripts (Bash, Zsh, sh), including extensionless scripts with shell shebangs
- Analyze script quality and maintainability
- Fix violations of Clean Code, SOLID, DRY, KISS, YAGNI
- Perform a security audit on scripts
- Refactor complex scripts

## Workflow

Copy this checklist and track progress:
```
Script Review Progress:
- [ ] Phase 0: Check Input
- [ ] Phase 1: Scope Extraction
- [ ] Phase 2: Analysis
- [ ] Phase 3: Reporting
- [ ] Phase 4: Verification
- [ ] Phase 5: Output
- [ ] Phase 6: Action Triggers
```

---

## Phase 0: Check Input

1. Check if the user provided specific script file(s) or pasted code to review.
2. **IF specific input provided:** Read the file(s) directly (and optionally check `git diff --staged <path>` / `git diff <path>` if reviewing changes only), then proceed to Phase 2.
3. **IF no input:** Proceed to Phase 1.

---

## Phase 1: Scope Extraction

### Fetch changes

```bash
git diff --staged --name-only
```

Filter to shell scripts (files matching `*.sh`, `*.bash`, `*.zsh` OR extensionless files whose first line matches `^#!.*(bash|sh|zsh)`).

**Decision tree:**
- **IF staged shell scripts found:** Retrieve diff with `git diff --staged -- <files>`.
- **IF staged empty:** Check unstaged changes with `git diff --name-only` (and untracked scripts via `git ls-files --others --exclude-standard`):
  - **IF unstaged/untracked shell scripts found:** Notify the user — `"No staged script changes found. Reviewing unstaged/untracked script changes instead."` — and inspect `git diff -- <files>` or file contents directly.
  - **IF both empty:** STOP. Output: `"No script changes found. Stage your changes (git add) or specify a script path to review."`

### Exclusion filters

Ignore these patterns:
- `node_modules/`, `vendor/`
- `.git/hooks/` (unless explicitly requested)
- Generated scripts

**Strict Rule:** When reviewing diffs, focus on modified lines + 5 lines of context (plus any called helper/trap affected by the change).

---

## Phase 2: Analysis

Evaluate every script against [references/SHARED_BASH_STANDARDS.md](references/SHARED_BASH_STANDARDS.md). Consult [references/CHECKLIST.md](references/CHECKLIST.md) on demand for categories touched by the diff rather than preloading every reference upfront.

### Static checks (run when available)

```bash
bash -n <script>
shellcheck -s bash <script>
```

### Priority order

| Priority | Category | Examples |
|----------|----------|----------|
| **P1** | Security | Unquoted `"$var"`, `eval`, unsafe `rm`/temp files, hardcoded secrets |
| **P2** | Error Handling | Missing `set -euo pipefail`, SC2155, silent `cd`, trailing-slash symlink bugs |
| **P3** | Clean Code / SRP | Function > 50 lines, `main()` > 20 lines, missing `local`, magic literals |
| **P4** | DRY | Duplicate 3+ line blocks, repeated patterns |
| **P5** | KISS / YAGNI | Over-engineering, useless `cat`, unused functions/variables |

---

## Phase 3: Reporting

**No prose praise or conversational summary.** Output strictly using [assets/review-template.md](assets/review-template.md):

### Issue block format

```markdown
**File:** `[path/to/script.sh]`

> **Code Under Review:**
> ```bash
> # The specific lines that are problematic
> bad_function() { ... }
> ```

* **Severity:** `[CRITICAL / MAJOR / MINOR]`
* **Principle:** `[SECURITY / ERROR_HANDLING / CLEAN_CODE / SOLID / DRY / KISS / YAGNI]`
* **Issue:** [Concise explanation of *why* this violates the principle.]
* **Correction:**
    ```bash
    # The fixed version
    ```

---
```

### Severity definitions

| Severity | Criteria |
|----------|----------|
| **CRITICAL** | Security vulnerability, data loss risk, missing `set -euo pipefail`, unquoted destructive variables |
| **MAJOR** | Principle violation, SC2155, missing `local`, missing shebang, magic literals, long functions |
| **MINOR** | Hardcoded `#!/bin/bash`, line > 120 chars, style issue, minor KISS/YAGNI cleanup |

---

## Phase 4: Verification

1. **Silence on Success:** If a file adheres to all rules, output: `✅ [Filename]: No issues found.`
2. **No Fluff:** Never output `"Overall good job"` or `"Nice script."`
3. **Actionable Negatives Only:** Output only defects with working corrections.

---

## Phase 5: Output

### Extract issue key (optional for non-issue repos)

1. Get branch name: `git rev-parse --abbrev-ref HEAD`
2. If not `HEAD` (detached state), search branch name and user prompt for Jira (`[A-Z]+-[0-9]+`) or GitHub (`#[0-9]+` / `issue-[0-9]+`) keys.
3. **IF key found:** Save report to `<workspace_root>/ai/<issue-key>/review/review-<YYYY-MM-DD-HHmm>.md`.
4. **IF no key found (or detached `HEAD`):** Ask the user whether to provide an issue key, save under `<workspace_root>/ai/local/review/review-<YYYY-MM-DD-HHmm>.md`, or output in chat only.

> **`<workspace_root>`**: Active IDE workspace root folder if available; otherwise `git rev-parse --show-toplevel`.

---

## Phase 6: Action Triggers

After listing all issues, end with:

```
I have identified [X] issues ([Y] CRITICAL, [Z] MAJOR, [W] MINOR).

Would you like me to:
1. Apply all fixes automatically?
2. Show detailed explanation for specific issues?
3. Refactor the entire script following best practices?
4. Generate a commit message after fixes are staged? (invoke: **commit-message-generator**)
```

---

## Quick reference

| Find | Severity | Principle |
|------|----------|-----------|
| Unquoted `$variable` | CRITICAL | SECURITY |
| `eval` usage | CRITICAL | SECURITY |
| Missing `set -euo pipefail` | CRITICAL | ERROR_HANDLING |
| Missing `local` in function | MAJOR | CLEAN_CODE |
| Function > 50 lines / `main()` > 20 lines | MAJOR | SOLID / SRP |
| SC2155 (`readonly x=$(...)`) | MAJOR | ERROR_HANDLING |
| Magic numbers/strings | MAJOR | CLEAN_CODE |
| Missing shebang | MAJOR | ERROR_HANDLING |
| Hardcoded `#!/bin/bash` | MINOR | PORTABILITY |
| Unused function/variable | MINOR | YAGNI |

---

## Tone & Style

- **Radical Candor.** No fluff. No pleasantries. Go straight to flaws.
- **Strict Technical Lead.** Teach the security/architectural implication for every CRITICAL issue and provide working fixes.
