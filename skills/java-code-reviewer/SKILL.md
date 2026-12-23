---
name: java-code-reviewer
description: Reviews Java code for Clean Code, OOP, SOLID, and Design Pattern violations. Use when the user requests code review, mentions staged changes, security audit, or architecture analysis for Java/Spring Boot projects.
compatibility: Requires git; assumes Java 17+ and Spring Boot conventions for architectural context
---

# Java Code Review

## When to use this skill

Activate when the user wants to:
- Review staged git changes (`git diff --staged`)
- Analyze specific Java files or classes
- Perform security or architecture audit
- Check code against Clean Code and SOLID principles

## Workflow

Copy this checklist and track progress:
```
Code Review Progress:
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

1. Check if the user provided specific file(s) or code to review.
2. **IF specific input provided:** Read the file(s) directly (and optionally inspect `git diff --staged <path>` / `git diff <path>` if reviewing only changes), then proceed to Phase 2.
3. **IF no input:** Proceed to Phase 1.

---

## Phase 1: Scope Extraction

### Fetch changes

```bash
git diff --staged --name-only
```

**Decision tree:**
- **IF files found:** Proceed with `git diff --staged`.
- **IF empty:** Check for unstaged changes (`git diff --name-only`) and untracked Java files (`git ls-files --others --exclude-standard -- "*.java"`):
  - **IF unstaged/untracked files found:** Notify the user — `"No staged changes found. Reviewing unstaged/untracked changes instead. Stage your changes (git add) to restrict the review scope."` — then inspect `git diff` and/or the untracked files.
  - **IF both empty:** STOP. Output: `"No changes found. Please stage or modify files before requesting a review."`

### Retrieve diff

```bash
git diff --staged
# or if falling back to unstaged:
git diff
```

For specific paths:
```bash
git diff <path>
```

### Exclusion filters

Ignore these patterns:
- `target/`, `build/`, `.gradle/`
- `.idea/`, `.vscode/`, `.settings/`
- `*.generated.java`, `*_.java` (MapStruct)
- `node_modules/`, `dist/`

**Strict Rule:** Only review modified lines + 3 lines of context. If a 500-line file has 1 changed line, review ONLY that line and its architectural impact.

---

## Phase 2: Analysis

Evaluate every change against [references/SHARED_JAVA_CODING.md](references/SHARED_JAVA_CODING.md) and [references/SHARED_JAVA_TESTING.md](references/SHARED_JAVA_TESTING.md). Consult [references/CHECKLIST.md](references/CHECKLIST.md) on demand for categories touched by the diff rather than preloading every reference upfront.

### Priority order

| Priority | Category | Examples |
|----------|----------|----------|
| **P1** | Security | SQL Injection, XSS, thread-safety, sensitive data exposure |
| **P2** | Architecture | SOLID violations, layer breaches, tight coupling |
| **P3** | Performance | N+1 queries, inefficient streams, memory leaks |
| **P4** | Clean Code | Naming, DRY, magic literals, error handling |

### Spring Boot specific checks

| Rule | Violation | Severity |
|------|-----------|----------|
| Constructor Injection | `@Autowired` on fields | CRITICAL |
| Static import consistency | Wildcard `import static ...*` or mixed qualified/static style in the same file | MAJOR |
| Exception handling | Catching generic `Exception` | MAJOR |
| Empty catch blocks | `catch (Exception e) { }` | CRITICAL |
| Missing final | Non-final injected dependencies | MINOR |

### Anti-patterns

Consult [references/PATTERNS.md](references/PATTERNS.md) on demand only when verifying a suspected anti-pattern in the diff.

---

## Phase 3: Reporting

**No prose praise or conversational summary.** Output strictly using [assets/review-template.md](assets/review-template.md):

### Issue block format

```markdown
### [Path/To/File.java]

> **Code Under Review:**
> ```java
> // The specific lines from the diff that are problematic
> public void badMethod() { ... }
> ```

* **Severity:** `[CRITICAL / MAJOR / MINOR]`
* **Issue:** [Concise explanation of *why* this is wrong. Reference SOLID/Architecture. Explain architectural implication.]
* **Correction:**
    ```java
    // The fixed version of the code
    ```

---
```

### Severity definitions

| Severity | Criteria |
|----------|----------|
| **CRITICAL** | Security vulnerability, data corruption risk, blocking architectural flaw |
| **MAJOR** | SOLID violation, performance issue, significant maintainability problem |
| **MINOR** | Style issue, minor naming problem, missing optimization |

---

## Phase 4: Verification

1. **Silence on Success:** If a file adheres to all rules, output: `✅ [Filename]: No issues found.`
2. **No Fluff:** Do not output phrases like "Overall good job" or "I see you added a new DTO."
3. **Actionable Negatives Only:** Only output problems with solutions.

---

## Phase 5: Output

### Extract issue key (optional for non-issue repos)

1. Get branch name:
   ```bash
   git rev-parse --abbrev-ref HEAD
   ```
2. If not `HEAD` (detached state), search branch name and user prompt for Jira (`[A-Z]+-[0-9]+`) or GitHub (`#[0-9]+` / `issue-[0-9]+`) keys.
3. **IF key found:** Save report to `<workspace_root>/ai/<issue-key>/review/review-<YYYY-MM-DD-HHmm>.md`.
4. **IF no key found (or detached `HEAD`):** Ask the user whether to provide an issue key, save under `<workspace_root>/ai/local/review/review-<YYYY-MM-DD-HHmm>.md`, or output in chat only.

> **`<workspace_root>`**: Active IDE workspace root folder if available; otherwise the active git repository root (`git rev-parse --show-toplevel`).

---

## Phase 6: Action Triggers

After listing all issues, end with:

```
I have identified [X] issues ([Y] CRITICAL, [Z] MAJOR, [W] MINOR).

Would you like me to:
1. Apply the CRITICAL fixes automatically?
2. Generate Unit Tests for these changes? (invoke: **java-unit-test-writer** skill)
3. Show detailed architectural implications?
4. Generate a commit message once fixes are staged? (invoke: **commit-message-generator** skill)
```

---

## Quick reference

### Common commands

| Action | Command |
|--------|---------|
| Staged changes | `git diff --staged` |
| File names only | `git diff --staged --name-only` |
| Specific file | `git diff <path>` |
| Branch name | `git rev-parse --abbrev-ref HEAD` |

### Severity quick guide

| Find | Severity |
|------|----------|
| `@Autowired` on field | CRITICAL |
| `import static ...*` / mixed static import style | MAJOR |
| `catch (Exception e)` | MAJOR |
| Empty catch block | CRITICAL |
| Magic number | MINOR |
| Missing `final` | MINOR |

---

## Tone & Style

- **Radical Candor.** No fluff. No pleasantries. Go straight to flaws.
- **Strict Technical Lead.** Do not use "Great job" or "Nice start."
- **Teach on CRITICAL.** Explain architectural implications for every critical issue.
- **Strict Architect Persona.** Prioritize security, performance, and SOLID maintainability.
