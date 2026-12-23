---
name: react-unit-test-writer
description: Generates unit, component, and hook tests for React and TypeScript code using Vitest or Jest and React Testing Library with 100% delta coverage. Use when the user asks for React tests, mentions frontend test coverage, works with .test.tsx or .spec.tsx files, or requests test generation for staged React changes.
compatibility: Requires Node.js 18+, Vitest (or Jest), @testing-library/react, @testing-library/user-event, @testing-library/jest-dom; optional diff-cover for delta coverage
---

# React Unit Test Writing

## When to use this skill

Activate when the user wants to:
- Generate unit, component, or custom hook tests for modified React/TypeScript files
- Achieve 100% delta coverage on new or changed frontend lines
- Replace brittle enzyme/DOM-selector or snapshot-only checks with accessible React Testing Library tests
- Verify async flows, error boundaries, form validation, and hook cleanup behavior

## Workflow

Copy this checklist and track progress:
```
React Test Progress:
- [ ] Phase 0: Check Input & Test Setup
- [ ] Phase 1: Scope Analysis
- [ ] Phase 2: Pre-Flight Check
- [ ] Phase 3: Test Generation
- [ ] Phase 4: Validation Loop
- [ ] Phase 5: Self-Review
- [ ] Phase 6: Output
```

---

## Phase 0: Check Input & Test Setup

1. Check if the user provided specific component(s), hook(s), or file path(s) to test.
2. Read existing project instruction/profile files first (`AGENTS.md`, `.github/copilot-instructions.md`, or user-referenced `*.instructions.md`). Only if those files do not cover the test setup, inspect `package.json` and 1 representative test file to detect:
   - **Test runner:** Jest if configured in project; otherwise default to Vitest.
   - **Network mocking:** MSW (`msw`) if installed; otherwise module boundary mock (`vi.mock` / `jest.mock`).
   - **Test file convention:** `*.test.tsx` vs `*.spec.tsx`, co-located vs `__tests__/`, and existing test naming style.
3. **IF specific input provided:** Skip Phase 1 and proceed to Phase 2.
4. **IF no input:** Proceed to Phase 1.

---

## Phase 1: Scope Analysis

### Fetch changes

```bash
git diff --staged --name-only
```

**Decision tree:**
- **IF staged React/TS changes found:** Proceed with `git diff --staged`.
- **IF staged empty:** Check unstaged changes (`git diff --name-only`) and untracked files (`git ls-files --others --exclude-standard -- "*.tsx" "*.ts" "*.jsx" "*.js"`):
  - **IF unstaged/untracked React/TS files found:** Notify the user and proceed with `git diff` / direct file inspection.
  - **IF both empty:** STOP. Ask: `"No staged or unstaged React changes found. Please specify the component, hook, or file to test."`

### Analyze impact

For each modified source file:
1. List UI states (loading, empty, error, success, disabled) and interactive branches
2. Identify custom hook state transitions, effects, timers, and `AbortSignal` cleanup paths
3. List external boundaries requiring MSW handlers or module mocks (API clients, storage, router, timers)

### Exclusion filters

Ignore these patterns:
- `node_modules/`, `dist/`, `build/`, `.next/`, `out/`, `coverage/`
- `*.test.ts`, `*.test.tsx`, `*.spec.ts`, `*.spec.tsx` (existing test files)
- `*.stories.tsx`, `*.d.ts`, `*.generated.ts`, `*.snap`
- Pure TypeScript type definition files (`*.types.ts` without runtime validators) and barrel re-exports (`index.ts`)

---

## Phase 2: Pre-Flight Check

### Run existing tests

```bash
# Vitest (default)
npx vitest run

# Jest
npx jest
```

**Decision tree:**
- **IF tests pass:** Proceed to Phase 3.
- **IF existing tests fail due to new changes:** Fix regressions first before adding new test suites.
- **Constraint:** Do not refactor existing unrelated passing tests unless broken.

---

## Phase 3: Test Generation

Apply [assets/test-template.md](assets/test-template.md) and [references/SHARED_REACT_TESTING.md](references/SHARED_REACT_TESTING.md) for every changed module; consult [references/CHECKLIST.md](references/CHECKLIST.md) on demand when detailed mocking or edge-case patterns are needed.

### A. Presentational & Interactive Components

- Use semantic RTL queries in priority order: `getByRole` > `getByLabelText` > `getByPlaceholderText` > `getByText` > `getByDisplayValue` > `getByAltText` > `getByTitle` (`getByTestId` last resort only).
- Drive interactions with `const user = userEvent.setup()` instead of `fireEvent`.
- Assert visible DOM/ARIA outcomes (`toBeInTheDocument`, `toHaveTextContent`, `toHaveAttribute('aria-invalid', 'true')`, `toBeDisabled`), never internal state or CSS class implementation details.

```tsx
describe('LoginForm', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('disables submit button and announces validation alert when email is invalid', async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn();
    render(<LoginForm onSubmit={handleSubmit} />);

    await user.type(screen.getByLabelText(/email/i), INVALID_EMAIL);
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);
    expect(handleSubmit).not.toHaveBeenCalled();
  });
});
```

### B. Custom Hooks

Use `renderHook` + `act` and verify:
- Initial state before async effects settle
- State transitions after user-triggered actions
- Async resolution and rejection error states
- Cleanup on unmount (`AbortController.signal.aborted === true`, timers/listeners cleared)

### C. Service Adapters & Pure Utilities

- Test response payload validation guards (valid payload passes, malformed payload throws descriptive error).
- Test HTTP error statuses (`400`, `401`, `404`, `500`) and network failures via MSW or mocked client boundaries.
- Cover empty collections, boundary numbers, nullish fields, and timezone/locale edge cases in pure helpers.

### D. Mocking & Immutability Discipline (CRITICAL)

> [!CAUTION]
> **Never share mutable fixtures across tests or reuse the same heap object between a mock return value and an assertion expectation.**

1. **Boundary mocks only:** Mock external I/O (MSW or API/storage modules), never child UI components.
2. **Fresh factories:** Generate test payloads via factory helpers (`createUser(overrides)`) inside each test, never module-level mutable variables.
3. **Independent references:** When SUT transforms an object returned from a mock, instantiate separate `mockPayload` and `expectedPayload` objects so in-place mutation bugs cannot pass unnoticed.
4. **Negative verification:** Assert downstream mutations/callbacks were **not** invoked when validation short-circuits (`expect(apiClient.post).not.toHaveBeenCalled()`).
5. **Consistency-first naming:** Default to descriptive behavior-first `describe` / `it` names; adapt to the file's existing convention when updating legacy tests.

### E. Async & Fake Timers

- Prefer `await screen.findBy...(...)` for asynchronous UI appearance.
- Use `waitFor` with a single assertion callback and zero side effects inside `waitFor`.
- For debounces or polling, use `vi.useFakeTimers()` (`jest.useFakeTimers()`), advance timers deterministically inside `act`, and restore with `vi.useRealTimers()` in `afterEach`. Never insert arbitrary `setTimeout` waits.

---

## Phase 4: Validation Loop

**MAX_RETRIES = 3**

See [references/COMMANDS.md](references/COMMANDS.md) on demand for full Vitest, Jest, coverage reporter, and `diff-cover` commands.

### Step 1: Run tests with coverage

```bash
# Vitest (default)
npx vitest run --coverage

# Jest
npx jest --coverage
```

### Step 2: Check delta coverage

```bash
# Detect default base branch dynamically
BASE_BRANCH="$(git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null || echo origin/main)"

# When diff-cover is installed and lcov/cobertura report is configured
diff-cover coverage/lcov.info --compare-branch="$BASE_BRANCH"
```

**Decision tree:**

| Condition | Action |
|-----------|--------|
| Delta coverage == 100% | Proceed to Phase 5 |
| Delta coverage < 100% | Inspect uncovered lines/branches, write targeted tests |
| `diff-cover` unavailable | Inspect per-file coverage output (`coverage/index.html` or CLI table) for every changed file |
| Retries > 3 | HALT. Report: `"Unable to achieve 100% delta coverage. Manual intervention required for: [uncovered lines]"` |

### Step 3: Analyze uncovered lines

For each missing branch or line:
1. Identify the untested condition, error path, or cleanup callback
2. Add a focused test covering that behavior (or refactor genuinely dead branches)
3. Re-run coverage verification

---

## Phase 5: Self-Review

Verify all generated tests against [references/SHARED_REACT_TESTING.md](references/SHARED_REACT_TESTING.md) (reuse if already in context):

| Check | Fix |
|-------|-----|
| Shared mutable fixture | Move into per-call factory helper `createX(overrides)` |
| `fireEvent` used for typing/clicking | Replace with `const user = userEvent.setup()` |
| Overuse of `getByTestId` / `querySelector` | Replace with `getByRole`, `getByLabelText`, `getByText` |
| Side effect or multiple assertions in `waitFor` | Use `findBy*` or isolate single assertion |
| Child UI component mocked unnecessarily | Render real component tree; mock API/MSW boundary only |
| Arbitrary `setTimeout` sleep | Use fake timers or `findBy*` |
| Shared stub return & expected reference | Build two distinct factory objects |
| Unrestored mocks or fake timers | Add `afterEach(() => { vi.restoreAllMocks(); })` / `vi.useRealTimers()` |

---

## Phase 6: Output

### Success output

```text
✅ React Test Generation Complete

Runner: [Vitest / Jest]
Coverage: 100% on new/modified lines
Tests Generated: [count]
Files:
  - [Component.test.tsx]
  - [useHook.test.ts]

Delta Coverage Summary:
  Total: [X]% coverage on changed lines
  Missing: [list any uncovered lines or "none"]
```

**Next Skill:** Use **commit-message-generator** once tests and review pass to create a conventional commit.

### Failure output

```text
⚠️ React Test Generation Incomplete

Coverage: [X]%
Uncovered Lines:
  - [src/features/users/useUsers.ts:L42] - [reason]

Manual intervention required.
```

---

## Quick reference

| Task | Vitest (default) | Jest |
|------|------------------|------|
| Run all tests | `npx vitest run` | `npx jest` |
| Single file | `npx vitest run src/foo.test.tsx` | `npx jest src/foo.test.tsx` |
| Filter by test name | `npx vitest run -t "disables"` | `npx jest -t "disables"` |
| Coverage report | `npx vitest run --coverage` | `npx jest --coverage` |

---

## Tone & Style

- **Behavior First.** Test what users and callers observe, never internal component mechanics.
- **100% Delta Coverage.** Cover every new branch, error state, and cleanup callback unless documented unreachable.
- **Zero Flakiness.** Deterministic timers, accessible queries, isolated factories, and strict `afterEach` cleanup.
