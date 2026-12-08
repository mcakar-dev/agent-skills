<!-- AUTO-GENERATED FROM shared/react-testing-standards.md — DO NOT EDIT DIRECTLY. Run ./scripts/sync-shared.sh to update. -->

# Shared React Testing Standards

Canonical frontend testing standards shared across React code generation, code review, and unit test writing skills.

---

## 1. Tech Stack & Project Detection

| Component | Default Standard | Auto-Detection Rule |
|-----------|------------------|---------------------|
| Test Runner | Vitest (`vitest`) | Inspect `package.json`: use Jest if the project uses Jest; otherwise default to Vitest |
| DOM Queries | `@testing-library/react` (`screen`, `render`, `renderHook`, `within`, `waitFor`) | Use `@testing-library/jest-dom` matchers (`toBeInTheDocument`, `toHaveAccessibleName`, `toBeDisabled`) |
| User Interaction | `@testing-library/user-event` (`const user = userEvent.setup()`) | Prefer `userEvent` over low-level `fireEvent` |
| Network Mocking | Mock Service Worker (`msw`) if installed, or service/API adapter module boundary mocks (`vi.mock` / `jest.mock`) | Adapt cleanly to the repository's existing mocking setup |
| Coverage | `@vitest/coverage-v8` / Istanbul + `diff-cover` | 100% delta coverage target on new/modified lines |

---

## 2. Test Naming Convention (Consistency-First)

- **New test files (default):** Use clear, behavior-focused `describe` / `it` (or `test`) descriptions that specify the condition and observable outcome (`it('disables submit button when disabled is true', ...)`).
- **Existing test files (adapt to convention):** When modifying an existing `*.test.tsx` / `*.spec.tsx` file that already follows a different established naming convention (for example, `given_when_then`), match that file's convention rather than mixing styles.
- **Test file placement:** Match the repository's existing layout (`Component.test.tsx` co-located vs `__tests__/Component.test.tsx`).

```tsx
// GOOD — behavior-focused, readable failure output
describe('UserForm', () => {
  it('displays validation error when submitted with blank email', async () => {
    const user = userEvent.setup();
    render(<UserForm onSubmit={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /submit/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/email is required/i);
  });
});
```

---

## 3. React Testing Library Query Priority

Always query elements the way users and assistive technologies find them:

1. **Accessible to everyone:** `getByRole` (with `{ name: /.../i }`), `getByLabelText`, `getByPlaceholderText`, `getByText`, `getByDisplayValue`
2. **Semantic queries:** `getByAltText`, `getByTitle`
3. **Escape hatch (last resort only):** `getByTestId` — only when no semantic role, label, or visible text exists

> [!IMPORTANT]
> Never assert internal component state, private helper calls, CSS class names for behavior, or DOM structure via `container.querySelector(...)` when a semantic query applies.

---

## 4. Behavior Over Implementation & Async Discipline

- **Real user events:** Always initialize `const user = userEvent.setup()` inside the test before `await user.click(...)` or `await user.type(...)` so keyboard, focus, and change events mirror browser behavior.
- **Async queries over manual polling:** Prefer `await screen.findBy...(...)` for elements appearing asynchronously.
- **Clean `waitFor` usage:** Keep a single assertion inside `waitFor`, and never perform side effects (`user.click`, state mutations) inside `waitFor`.
- **No arbitrary sleeps:** Never use `new Promise(r => setTimeout(r, 500))` to wait for async work or debounces. For timers/debounces, use `vi.useFakeTimers()` (`jest.useFakeTimers()`), advance explicitly, and restore with `vi.useRealTimers()` in `afterEach`.

---

## 5. Boundary Mocking & Custom Hook Testing

- **Mock external boundaries, not child components:** Prefer MSW handlers or mocking the API client / service adapter boundary over mocking child UI components (`ChildCard`), so component integration and accessibility remain verified.
- **Custom hooks (`renderHook`):** Test non-trivial custom hooks with `renderHook(() => useCustomHook(...))` and wrap synchronous state transitions in `act(() => { ... })`. Verify initial state, updates, async error handling, and unmount cleanup (`AbortController.abort()`, cleared timers/listeners).

---

## 6. Isolation, Immutability & Reference Independence (CRITICAL)

- **No shared mutable fixtures:** Never declare mutable arrays/objects at `describe` or module scope and mutate them in `beforeEach` or tests. Create fresh instances per test via factory functions (`createUser(overrides)`).
- **Independent expected vs stub objects:** When passing an object into a service mock (`vi.fn().mockResolvedValue(mockUser)`) where code might transform or enrich it in place, construct a separate expected object (`const expectedUser = createUser(...)`) for `expect(...).toEqual(expectedUser)` so in-place mutation bugs cannot hide behind shared heap references.
- **Cleanup between tests:** Call `afterEach(() => { vi.restoreAllMocks(); })` (or Jest equivalent) and verify Testing Library DOM cleanup runs cleanly so state or spies never leak across test cases.
- **Assert negative flows:** When validation fails or an input is invalid, assert that submission/mutation callbacks or API adapters were **never** called (`expect(onSubmit).not.toHaveBeenCalled()`).

```tsx
// GOOD — isolated factory per call
export const createUser = (overrides: Partial<User> = {}): User => ({
  id: 'user-1',
  name: 'Alice',
  role: 'member',
  ...overrides,
});
```

---

## 7. Delta Coverage Target

- Aim for **100% coverage on new and modified lines** across components, hooks, utilities, and service adapters (via Vitest/Jest coverage reporters and `diff-cover` when available).
- If any line is genuinely unreachable (for example, an environment guard that cannot execute in JSDOM), document why and propose a refactor if the dead branch can be eliminated.
