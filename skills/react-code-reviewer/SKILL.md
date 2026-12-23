---
name: react-code-reviewer
description: Reviews React frontend code for Clean Code, component design, hooks correctness, performance, and security violations. Use when the user requests code review, mentions staged changes, security audit, or architecture analysis for React/TypeScript projects.
compatibility: Requires git; assumes React 18+ and TypeScript 5+
---

# React Code Review

## When to use this skill

Activate when the user wants to:
- Review staged git changes (`git diff --staged`) in a React project
- Analyze specific React components, hooks, or utilities
- Perform security or architecture audit on frontend code
- Check code against React best practices, Clean Code, and SOLID principles

**Scope:** This skill is exclusively for React frontend projects (`.tsx`, `.ts`, `.jsx`, `.js` files within React codebases). Do NOT activate for backend, Java, or non-React code.

## Workflow

Copy this checklist and track progress:
```
React Code Review Progress:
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
2. **IF specific input provided:** Read the file(s) directly (and optionally inspect `git diff --staged <path>` / `git diff <path>` if reviewing changes only), then proceed to Phase 2.
3. **IF no input:** Proceed to Phase 1.

---

## Phase 1: Scope Extraction

### Fetch changes

```bash
git diff --staged --name-only
```

**Decision tree:**
- **IF staged files found:** Retrieve diff with `git diff --staged`.
- **IF staged empty:** Check unstaged changes (`git diff --name-only`) and untracked React/TS files (`git ls-files --others --exclude-standard`):
  - **IF unstaged/untracked React files found:** Notify the user — `"No staged changes found. Reviewing unstaged/untracked changes instead. Stage your changes (git add) to restrict the review scope."` — and inspect `git diff` / untracked files.
  - **IF both empty:** STOP. Output: `"No changes found. Please stage or modify files before requesting a review."`

### Inclusion filters

Only review these patterns:
- `**/*.tsx`, `**/*.ts`
- `**/*.jsx`, `**/*.js` (in React projects)
- `**/*.css`, `**/*.module.css`, `**/*.scss` (only if directly related to a changed component)

### Exclusion filters

Ignore these patterns:
- `node_modules/`, `dist/`, `build/`, `.next/`, `out/`
- `.idea/`, `.vscode/`, `.cache/`
- `*.snap` (Jest snapshots)
- `*.generated.ts`, `*.d.ts`

*(Review `*.test.tsx` / `*.spec.tsx` files against P8 Testing rules when they appear in the diff or are explicitly requested.)*

**Strict Rule:** Only review modified lines + 3 lines of context. If a 300-line component has 1 changed line, review ONLY that line and its architectural impact.

---

## Phase 2: Analysis

Evaluate every change against [references/SHARED_REACT_CODING.md](references/SHARED_REACT_CODING.md) and [references/SHARED_REACT_TESTING.md](references/SHARED_REACT_TESTING.md). Consult [references/CHECKLIST.md](references/CHECKLIST.md) on demand for categories touched by the diff rather than preloading every reference upfront.

### Priority order

| Priority | Category | Examples |
|----------|----------|----------|
| **P1** | Security | `dangerouslySetInnerHTML`, exposed secrets, insecure event handlers, XSS |
| **P2** | Architecture | SRP violations in components, prop drilling, improper hook usage |
| **P3** | Performance | Missing memoization, unnecessary re-renders, missing `key` props |
| **P4** | Clean Code | Naming, DRY, magic literals, conditional rendering, accessibility |

### React-specific checks

| Rule | Violation | Severity |
|------|-----------|----------|
| No `dangerouslySetInnerHTML` with unsanitized input | Raw user input rendered as HTML | CRITICAL |
| No exposed secrets/keys in source | `apiKey`, `secret` literals in code | CRITICAL |
| No direct state mutation | `state.items.push(...)` | CRITICAL |
| Rules of Hooks | Hooks inside conditions/loops | CRITICAL |
| Missing `key` prop in lists | `array.map(item => <Component />)` | MAJOR |
| Missing `useCallback`/`useMemo` on unstable prop/dep | Unstable identity breaks memoized child or triggers `useEffect` loops (do not mandate premature memoization; skip if React Compiler handles it) | MAJOR |
| Missing exhaustive deps in `useEffect` | ESLint `react-hooks/exhaustive-deps` | MAJOR |
| No `any` type in TypeScript | `const handler = (e: any) => ...` | MAJOR |
| Prop drilling beyond 2 levels | Passing props through 3+ components | MAJOR |
| Components larger than 200 lines | God components | MAJOR |
| Inline object/function in JSX | `<Component style={{ ... }} />` per render | MINOR |
| Missing accessibility attributes | `<img>` without `alt`, buttons without `aria-label` | MINOR |

### Anti-patterns

Consult [references/PATTERNS.md](references/PATTERNS.md) on demand only when verifying a suspected anti-pattern in the diff.

---

## Phase 3: Reporting

**No prose praise or conversational summary.** Output strictly using [assets/review-template.md](assets/review-template.md):

### Issue block format

```markdown
### [path/to/Component.tsx]

> **Code Under Review:**
> ```tsx
> // The specific lines from the diff that are problematic
> const MyComponent = () => { ... }
> ```

* **Severity:** `[CRITICAL / MAJOR / MINOR]`
* **Issue:** [Concise explanation of *why* this is wrong. Reference React rules/architecture. Explain the implication.]
* **Correction:**
    ```tsx
    // The fixed version of the code
    ```

---
```

### Severity definitions

| Severity | Criteria |
|----------|----------|
| **CRITICAL** | Security vulnerability, direct state mutation, Rules of Hooks violation, data corruption risk |
| **MAJOR** | Performance regression, SOLID violation, significant maintainability problem, missing types |
| **MINOR** | Style issue, missing accessibility attribute, inline object in JSX, naming inconsistency |

---

## Phase 4: Verification

1. **Silence on Success:** If a file adheres to all rules, output: `✅ [Filename]: No issues found.`
2. **No Fluff:** Do not output phrases like "Overall good job" or "I see you added a new component."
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
2. Generate unit/component tests for these changes? (invoke: **react-unit-test-writer** skill)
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
| `dangerouslySetInnerHTML` with user input | CRITICAL |
| `state.x.push(...)` direct mutation | CRITICAL |
| Hook inside `if`/`for` | CRITICAL |
| `any` TypeScript type | MAJOR |
| Missing `key` in list | MAJOR |
| Missing `useEffect` dependency | MAJOR |
| Component > 200 lines | MAJOR |
| `<img>` missing `alt` | MINOR |
| Inline `style={{ }}` in JSX | MINOR |

---

## Tone & Style

- **Radical Candor.** No fluff. No pleasantries. Go straight to flaws.
- **Strict Technical Lead.** Prioritize security, hooks correctness, performance, and clean component architecture.
- **Teach on CRITICAL.** Explain browser security or rendering implications for every critical issue.
