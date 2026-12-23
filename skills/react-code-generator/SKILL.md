---
name: react-code-generator
description: Generates production-ready React and TypeScript code following TDD, Clean Architecture, and SOLID principles. Use when the user requests React component, custom hook, form, or frontend feature implementation, or mentions TDD workflow for React projects.
compatibility: Requires Node.js 18+, React 18+, TypeScript 5+, Vitest (or Jest), React Testing Library, and @testing-library/user-event
---

# React Code Generation

## When to use this skill

Activate when the user wants to:
- Implement a new React UI feature, form, or workflow following TDD
- Generate React components, custom hooks, and API adapters from a Technical Design Document
- Scaffold cleanly layered frontend modules (Types/Schemas → Service Adapter → Custom Hook → Component)
- Refactor or build accessible, strictly typed TypeScript React modules

## Workflow

Copy this checklist and track progress:
```
React Code Generation Progress:
- [ ] Phase 0: Input & Context
- [ ] Phase 1: Blueprint & Plan
- [ ] Phase 2: TDD Cycle (Red → Green → Refactor)
- [ ] Phase 3: Integration & Wiring
- [ ] Phase 4: Verification Loop
- [ ] Phase 5: Self-Review
- [ ] Phase 6: Handoff
```

---

## Phase 0: Input & Context

> **`<workspace_root>`**: Active IDE workspace root folder if available; otherwise the active git repository root (`git rev-parse --show-toplevel`).

### Gather requirements

1. **Check for Issue Key (optional):**
   > "Which Jira/GitHub Issue Key are we implementing? (optional — skip if not tracked by an issue)"

2. **Check for Technical Design Document (if Issue Key provided):**
   Inspect only `<workspace_root>/ai/<ISSUE_KEY>/document/` for `doc_<ISSUE_KEY>_*.md` (do **not** scan other issues).

3. **Decision tree:**
   - **IF Issue Key provided and a matching document exists** (e.g., `doc_<ISSUE_KEY>_ENG.md` or `doc_<ISSUE_KEY>_TR.md`): Read that file for requirements.
   - **ELSE:** Analyze the user prompt directly for requirements.

> [!CAUTION]
> **IF requirements are UNCLEAR → STOP. Ask clarifying questions (states, API contracts, validation rules, error UX). Do NOT assume or guess.**

### Inspect existing project conventions

Read existing project instruction/profile files first (`AGENTS.md`, `.github/copilot-instructions.md`, or user-referenced `*.instructions.md`). Only if those files do not cover the needed conventions, inspect `package.json`, `tsconfig.json`, and 1–2 representative files in `src/` to detect:
- **Framework & bundler:** Vite, Next.js (App/Pages Router), Remix, etc.
- **Test runner & libraries:** Vitest vs Jest, RTL, `@testing-library/user-event`, MSW
- **Data fetching & forms:** TanStack Query, SWR, native `fetch`/Axios, React Hook Form + Zod
- **Styling & layout:** CSS Modules, Tailwind, feature-based (`features/<name>/`) vs layer-based directories

> [!IMPORTANT]
> * **Adapt to existing project patterns.** Match established folder layout, test runner, and naming conventions instead of introducing conflicting tools.
> * **Apply Clean Architecture, React 18/19, and SOLID standards** — follow [references/SHARED_REACT_CODING.md](references/SHARED_REACT_CODING.md) and [references/SHARED_REACT_TESTING.md](references/SHARED_REACT_TESTING.md) as baseline standards; load detailed references (`CHECKLIST.md`, `CODING_RULES.md`) on demand rather than bulk-preloading all references.

---

## Phase 1: Blueprint & Plan

### Architectural analysis

Identify required modules along clean frontend boundaries:

| Layer | Module | Responsibility |
|-------|--------|----------------|
| Domain / Contracts | `<feature>.types.ts` | Props interfaces, discriminated unions, runtime type guards / schemas |
| Service / Adapter | `<feature>Api.ts` | Pure HTTP/storage boundary with `AbortSignal`, payload validation, typed errors |
| Orchestration | `use<Feature>.ts` | Custom hook managing state transitions, side effects, cleanup |
| Presentation | `<Feature>.tsx` | Accessible UI component (≤ 200 lines) with loading/empty/error/success views |
| Tests | `<Feature>.test.tsx`, `use<Feature>.test.ts` | Behavior-focused RTL + `userEvent` unit/component/hook tests |

### Layer isolation check

> [!CAUTION]
> **Components MUST NOT embed raw `fetch()` calls, secret keys, or multi-step data transformations directly in JSX.** Keep network/storage I/O in service adapters and orchestration in hooks.

### DIP vs. YAGNI justification

> [!IMPORTANT]
> * **Boundary DIP:** Separating API/storage adapters and custom hooks from UI components creates clean testable boundaries and is **not** speculative generality.
> * **No Speculative Generality:** Do **not** wrap simple utilities in single-implementation interfaces, add Redux/Context for local 1–2 level state, or introduce generic abstractions for one-off UI logic.

### Propose file structure

Before generating code, output:
```text
I plan to create:
1. `src/features/users/user.types.ts` (Domain types & type guards)
2. `src/features/users/userApi.ts` (API adapter with AbortSignal)
3. `src/features/users/useUsers.ts` (State & async lifecycle hook)
4. `src/features/users/UserList.tsx` (Accessible presentational/container view)
5. `src/features/users/UserList.test.tsx` (Component & interaction tests)
6. `src/features/users/useUsers.test.ts` (Hook tests)

Proceed?
```

**Wait for user confirmation before Phase 2.**

---

## Phase 2: TDD Cycle

> [!IMPORTANT]
> **Do NOT implement feature logic until failing tests are defined and run.**

### Step A: Contracts & Skeleton

Define strict types (avoid `any` and impossible boolean combinations) and stub exports:

```tsx
export interface User {
  readonly id: string;
  readonly name: string;
  readonly email: string;
}

export type AsyncState<T> =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'success'; readonly data: readonly T[] };
```

### Step B: Red Phase (Write Failing Tests)

Consult [references/CHECKLIST.md](references/CHECKLIST.md) on demand if detailed TDD, RTL query hierarchy, isolation, or async test rules are needed.

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UserFilterForm } from './UserFilterForm';

const QUERY_ADMIN = 'alice';

describe('UserFilterForm', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('submits trimmed search term when valid query is entered', async () => {
    const user = userEvent.setup();
    const handleSearch = vi.fn();
    render(<UserFilterForm onSearch={handleSearch} />);

    await user.type(screen.getByRole('searchbox', { name: /search users/i }), `  ${QUERY_ADMIN}  `);
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(handleSearch).toHaveBeenCalledTimes(1);
    expect(handleSearch).toHaveBeenCalledWith(QUERY_ADMIN);
  });

  it('displays validation error and skips submit when query is blank', async () => {
    const user = userEvent.setup();
    const handleSearch = vi.fn();
    render(<UserFilterForm onSearch={handleSearch} />);

    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/enter a search term/i);
    expect(handleSearch).not.toHaveBeenCalled();
  });
});
```

**Run tests — they MUST fail:**
```bash
npx vitest run src/features/users/UserFilterForm.test.tsx
# Or for Jest repositories:
npx jest src/features/users/UserFilterForm.test.tsx
```

### Step C: Green Phase (Clean Implementation)

Implement minimal, clean modules that satisfy every failing test:

- **Service Adapter:** Validate unknown API responses with type guards/schemas and accept `AbortSignal`.
- **Custom Hook:** Derive values without redundant state/effects; abort in-flight requests on unmount.
- **Component:** Keep ≤ 200 lines, use semantic HTML (`<button type="button">`, `<label>`), explicit boolean guards (`{items.length > 0 ? ... : ...}`), and immutable state updates.

### Step D: Refactor

Refine implementation (consult [references/CODING_RULES.md](references/CODING_RULES.md) on demand when refactoring complex hooks, types, or JSX):

| Check | Action |
|-------|--------|
| Component > 200 lines | Decompose into focused subcomponents |
| Logic in JSX `return` | Extract helper or custom hook |
| Magic literals | Extract to `UPPER_SNAKE_CASE` constants |
| Duplicate JSX/hook logic | Extract shared component or custom hook |
| Unsafe types (`any`, blind `as`, `!`) | Replace with strict interfaces, type guards, optional chaining |
| Derived state in `useEffect` | Compute directly during render |

---

## Phase 3: Integration & Wiring

1. Wire route/container integration and code-split heavy views with `React.lazy` + `React.Suspense`.
2. Wrap feature routes or unstable async boundaries in an `ErrorBoundary` with accessible fallback UI.
3. Verify keyboard flow (`Tab`, `Enter`, `Escape`) and ARIA states (`aria-invalid`, `aria-describedby`, `role="alert"`).
4. Ensure client environment variables (`VITE_*`, `NEXT_PUBLIC_*`, `REACT_APP_*`) hold non-secret public configuration only.

---

## Phase 4: Verification Loop

**MAX_RETRIES = 3**

Run project typecheck, linter, tests, and coverage:

```bash
# TypeScript strict check
npx tsc --noEmit

# Linter (skip only if no lint script exists)
npm run lint

# Tests + coverage (Vitest default; use npx jest --coverage for Jest)
npx vitest run --coverage
```

**Decision tree:**

| Condition | Action |
|-----------|--------|
| Typecheck or lint fails | Fix type errors, hooks lint warnings, or a11y violations |
| Tests fail | Debug hook lifecycle, async queries, or implementation |
| Coverage < 100% on new lines | Add targeted tests or document genuinely unreachable branch |
| All checks pass | Proceed to Phase 5 |
| Retries > 3 | HALT. Report blocking issue to user. |

---

## Phase 5: Self-Review

Audit all generated files against [references/SHARED_REACT_CODING.md](references/SHARED_REACT_CODING.md) and [references/SHARED_REACT_TESTING.md](references/SHARED_REACT_TESTING.md) (reuse if already in context), and consult [references/CODING_RULES.md](references/CODING_RULES.md) on demand for edge-case patterns. If **react-code-reviewer** is installed, also run its P1–P4 review checks.

| Principle / Rule | Verification |
|------------------|--------------|
| **Security** | No unsanitized `dangerouslySetInnerHTML`, no `javascript:` URLs, no secrets in client bundle |
| **SOLID & Boundaries** | Thin JSX components (≤ 200 lines), I/O isolated in service/hook layer, focused props (ISP) |
| **Hooks & Performance** | Rules of Hooks intact, exhaustive deps, cleanup on unmount, stable keys, no premature memoization |
| **TypeScript & A11y** | Zero `any`, runtime validation on `unknown`, semantic buttons/labels/alt text |
| **Clean Code** | No magic literals, no derived-state `useEffect`, no inline *what* comments, no falsy `{count && ...}` |

---

## Phase 6: Handoff

Output summary:

```text
✅ Feature Implementation Complete

Issue Key: [ISSUE_KEY or local]

Files Created / Updated:
- [List source and test files]

TDD Cycle:
- Tests written: [count]
- Tests passing: [count]
- Coverage: [X]% on new lines

Checks:
- tsc --noEmit: ✅ Passing
- Lint & Tests: ✅ Passing

Ready for code review.
```

**Next Skill:** Invoke **react-code-reviewer** to audit staged changes, and **react-unit-test-writer** if additional delta-coverage cases are needed before **commit-message-generator**.

---

## Critical constraints

| Constraint | Rule |
|------------|------|
| **No live HTTP calls in tests** | Always mock at MSW or service-adapter boundary; never hit live APIs |
| **Client secret hygiene** | Never store private keys/tokens in frontend code or `VITE_*`/`NEXT_PUBLIC_*` env vars |
| **Unclear requirements** | STOP and ask clarifying questions before generating files |
| **TypeScript strictness** | Never use `any` or silence errors with blind `as` / `!` assertions |
| **Tests before code** | Complete Red Phase test definitions and run them before implementation |

---

## Tone & Style

- **Strict Frontend Architect.** Production-ready TypeScript and React only — no quick fixes or untyped shortcuts.
- **Clean Boundaries First.** Separate domain contracts, API adapters, hooks, and UI before writing JSX.
- **TDD & Accessibility by Default.** Tests and WCAG semantics are part of the core feature, not follow-up polish.
