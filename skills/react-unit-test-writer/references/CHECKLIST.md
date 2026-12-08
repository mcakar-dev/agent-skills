# React Unit Test Writing Checklist

Detailed verification guide for React Testing Library, `userEvent`, hook testing, boundary mocking, and async determinism. Canonical cross-skill rules live in [SHARED_REACT_TESTING.md](SHARED_REACT_TESTING.md).

---

## 1. RTL Query Hierarchy Checklist

Use queries in priority order from top to bottom:

| Priority | Query | When to Use |
|----------|-------|-------------|
| 1 | `getByRole(role, { name })` | Buttons, links, headings, checkboxes, textboxes, alerts, progressbars |
| 2 | `getByLabelText` | Form fields associated with `<label>` or `aria-label` |
| 3 | `getByPlaceholderText` | Inputs only when no label exists (flag missing label as a11y fix if possible) |
| 4 | `getByText` | Non-interactive visible content (`p`, `span`, `td`, headings without role conflict) |
| 5 | `getByDisplayValue` | Form inputs pre-populated with a current value |
| 6 | `getByAltText` | `<img>` elements |
| 7 | `getByTitle` | Elements with semantic `title` attribute |
| 8 | `getByTestId` | Escape hatch ONLY when none of queries 1–7 apply |

---

## 2. User Interaction & Accessibility Checks

- [ ] Always call `const user = userEvent.setup()` at the start of the test (before `render(...)` if fake timers require wiring `advanceTimers`, or right before interactions).
- [ ] Never pass invalid/unfocused `fireEvent.change` when `await user.type(...)` or `await user.clear(...)` covers realistic typing, focus, and blur.
- [ ] Verify accessible validation states (`role="alert"`, `aria-invalid="true"`, `aria-describedby` message binding).
- [ ] Verify keyboard usability when custom key handling exists (`await user.keyboard('{Escape}')` / `{Enter}`).

---

## 3. Custom Hook & Cleanup Checklist

When testing hooks via `renderHook`:

- [ ] Assert initial synchronous return state before async updates resolve.
- [ ] Wrap synchronous callback invocations (`result.current.reset()`) in `act(() => { ... })`.
- [ ] Trigger `unmount()` during a pending async request or active timer and assert `AbortSignal.aborted === true` (or `clearTimeout`/`removeEventListener` ran cleanly without state-update warnings).
- [ ] Cover error/catch branches as well as aborted requests (`controller.signal.aborted` early return).

---

## 4. Boundary Mocking & Anti-Patterns

| Anti-Pattern | Risk | Required Fix |
|--------------|------|--------------|
| Mocking child UI components (`vi.mock('./UserRow')`) | Hides prop contract & accessibility bugs | Render real child UI; mock network/API adapter boundary instead |
| Shared top-level mutable object (`const user = ...`) | Order-dependent test leaks | Export factory `createUser(overrides)` returning fresh objects |
| Same object passed as mock return & expected value | In-place mutation hides failures | Build two separate factory calls (`mockUser` vs `expectedUser`) |
| Side effect inside `waitFor(() => { user.click(...); })` | Runs click repeatedly on retry loops | Perform actions outside `waitFor`; assert a single condition inside `waitFor` |
| Calling `new Promise(r => setTimeout(r, 300))` | Slow, flaky CI failures | Use `findBy*` or `vi.useFakeTimers()` + `vi.advanceTimersByTime(...)` |
| Snapshot-only test (`expect(asFragment()).toMatchSnapshot()`) | Fragile markup coupling without asserting behavior | Assert accessible roles, text, and interaction outcomes |
| Unrestored spies (`vi.spyOn`) | Pollutes subsequent suites | Enforce `afterEach(() => { vi.restoreAllMocks(); })` |
