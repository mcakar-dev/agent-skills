# React Test & Coverage Commands Reference

Quick reference for running Vitest, Jest, coverage reports, and `diff-cover` delta coverage analysis.

---

## Vitest Commands (Default)

```bash
# Run all tests once (non-watch)
npx vitest run

# Run a single test file
npx vitest run src/features/users/UserList.test.tsx

# Run tests matching a pattern
npx vitest run -t "disables submit button"

# Run with coverage report
npx vitest run --coverage
```

### Recommended `vitest.config.ts` Coverage Setup

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'cobertura'],
      reportsDirectory: './coverage',
    },
  },
});
```

---

## Jest Commands (When Project Uses Jest)

```bash
# Run all tests
npx jest

# Run a single test file
npx jest src/features/users/UserList.test.tsx

# Run tests matching a pattern
npx jest -t "disables submit button"

# Run with coverage report
npx jest --coverage
```

### Recommended `jest.config.ts` Coverage Reporters

```ts
export default {
  coverageReporters: ['text', 'lcov', 'cobertura'],
  coverageDirectory: 'coverage',
};
```

---

## Delta Coverage with `diff-cover`

```bash
# Install diff-cover if unavailable
pip install diff-cover

# Detect repository default base branch dynamically
BASE_BRANCH="$(git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null || echo origin/main)"

# Run against LCOV or Cobertura output
diff-cover coverage/lcov.info --compare-branch="$BASE_BRANCH"
# Or with Cobertura XML:
diff-cover coverage/cobertura-coverage.xml --compare-branch="$BASE_BRANCH"
```

---

## Troubleshooting

| Issue | Resolution |
|-------|------------|
| Vitest enters watch mode | Always pass `vitest run` in non-interactive shells and CI |
| Missing coverage provider package | Install `@vitest/coverage-v8` (or `@vitest/coverage-istanbul`) matching `vitest` version |
| `lcov.info` not generated | Add `'lcov'` to `coverage.reporter` (Vitest) or `coverageReporters` (Jest) |
| Fake timers freeze `userEvent` | Pass `{ advanceTimers: vi.advanceTimersByTime }` to `userEvent.setup(...)` and call `vi.useRealTimers()` in `afterEach` |
| `diff-cover` unavailable in environment | Generate `coverage/lcov-report/index.html` and inspect every changed file line-by-line manually |
