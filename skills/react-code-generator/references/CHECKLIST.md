# React TDD & Pre-Handoff Checklist

Verification rules for Red-phase tests and refactored production code during `react-code-generator` execution.

---

## 1. Red Phase Test Checklist

Before writing implementation code, confirm the test suite covers:

- [ ] **Happy path:** Primary user workflow produces expected visible DOM, callbacks, or hook return state
- [ ] **Async states:** Loading indicator (`role="progressbar"` / `aria-busy`), empty state, and error alert (`role="alert"`) verified
- [ ] **Validation & negative flows:** Invalid input triggers accessible error message and asserts submit/API mock was **not** invoked (`not.toHaveBeenCalled()`)
- [ ] **Edge cases:** Empty arrays, whitespace-only input, boundary counts, disabled states
- [ ] **Accessibility contracts:** Controls queried by `getByRole` / `getByLabelText`; error messages wired with `aria-describedby` or `role="alert"`
- [ ] **Cleanup & cancellation:** Custom hooks abort pending requests (`AbortController`) and clear timers/listeners on unmount
- [ ] **Red run executed:** `npx vitest run <test-file>` (or Jest) confirmed failing before implementation begins

---

## 2. Mocking & Isolation Checklist

- [ ] External I/O mocked only at MSW or service-adapter module boundaries (no mocking child UI components)
- [ ] `const user = userEvent.setup()` created per test instead of `fireEvent`
- [ ] Fresh test data generated via factory helpers (`createUser(overrides)`), never shared mutable top-level fixtures
- [ ] Separate mock return instances vs expected assertion objects when SUT could transform payloads
- [ ] `afterEach(() => { vi.restoreAllMocks(); })` resets spies cleanly (plus `vi.useRealTimers()` if fake timers are used)

---

## 3. Clean Code & SOLID Pre-Handoff Checklist

| Check | Standard | Pass Criteria |
|-------|----------|---------------|
| **Component Size** | SRP | Each component ≤ 200 lines |
| **Layer Separation** | DIP | Zero direct `fetch()` calls or complex transforms inside JSX `return` |
| **State Design** | Correctness | Discriminated unions instead of impossible boolean combinations; immutable state updates |
| **Effects** | Hooks Rules | Exhaustive dependency arrays; no derived state in `useEffect`; cleanup returned |
| **Type Safety** | TypeScript 5+ | Zero `any`, zero `!` non-null assertions, runtime type guards on unknown API data |
| **Security** | P1 | Zero unsanitized HTML, zero client-bundle secrets, validated dynamic URLs |
| **Accessibility** | WCAG 2.1 AA | Semantic buttons/links/labels, `alt` text on images, keyboard reachable |
| **Test Naming & Coverage** | Standards | Descriptive `describe`/`it` (or matched legacy convention); 100% delta coverage on new lines |
