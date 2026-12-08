<!-- AUTO-GENERATED FROM shared/react-coding-standards.md — DO NOT EDIT DIRECTLY. Run ./scripts/sync-shared.sh to update. -->

# Shared React Coding & Architecture Standards

Canonical coding, SOLID, Clean Architecture, React 18/19, TypeScript 5+, security, and accessibility standards shared across React code generation and code review skills.

---

## 1. Tech Stack & Conventions

| Component | Standard |
|-----------|----------|
| UI Library | React 18+ / 19+ (functional components + hooks only; no class components except `ErrorBoundary`) |
| Language | TypeScript 5+ (`strict: true`, no implicit or explicit `any`) |
| Architecture | Clean separation: Domain Types/Schemas → API/Service Adapters → Custom Hooks → Presentational Components |
| Styling & State | Adapt to the host repository's established stack (CSS Modules, Tailwind, Zustand, TanStack Query, React Hook Form, Zod, etc.) |

---

## 2. SOLID & Clean Architecture (DIP vs. YAGNI Boundary)

| Principle | Rule |
|-----------|------|
| **SRP** | Components ≤ 200 lines; hooks and utilities focused on a single concern. Split components mixing API fetching, business logic, and rendering. |
| **OCP** | Extend component/UI variants via composition (`children`, render slots, configuration maps) rather than growing `switch`/`if-else` type chains. |
| **LSP** | Wrapper/specialized components extending native HTML or base prop interfaces must preserve all standard behaviors (`disabled`, `aria-*`, `className`, `ref` forwarding) without breaking parent contracts. |
| **ISP** | Pass narrow, focused prop interfaces (`{ id, name }`) instead of passing entire oversized domain/store objects when only two fields are needed. |
| **DIP** | Depend on service/adapter contracts, typed props, or context interfaces at **architectural boundaries** (API/storage clients, router, cross-feature ports) rather than calling `fetch()` directly inside JSX components. |
| **YAGNI** | Do **not** introduce single-implementation service interfaces, DI containers, global Context providers for 1–2 level local state, or speculative feature flags where direct modules/hooks suffice. |

> **Architectural Clarification (DIP vs. YAGNI):** Separating network/storage I/O (`api/`, `services/`) and stateful orchestration (`hooks/`) from pure UI components is a mandatory architectural boundary, not over-engineering. Wrapping every internal helper function in an interface or creating Contexts for local UI state is speculative generality (`[MAJOR]`).

---

## 3. React Hooks & Rendering Discipline

- **Rules of Hooks (CRITICAL):** Never call hooks conditionally, inside loops, or after early returns. Always prefix custom hooks with `use`.
- **Immutable State Updates (CRITICAL):** Never mutate state objects or arrays in place (`push`, `splice`, `sort`, property reassignment). Return new copies via functional updaters (`setItems(prev => [...prev, item])`).
- **No Derived State in `useEffect`:** Compute values derived from props or existing state directly during render (or via `useMemo` only if genuinely expensive).
- **Effect Hygiene & Cleanup:** Every `useEffect` must list an exhaustive dependency array and return a cleanup function for subscriptions, timers, event listeners, or in-flight requests (`AbortController`).
- **Stable List Keys:** Never omit `key` or use dynamic array indices (`index`) for lists that can reorder, insert, or delete. Use stable unique IDs (`item.id`).
- **Targeted Memoization (React 18/19):** Avoid premature `React.memo`/`useCallback`/`useMemo` on trivial components; apply them specifically when stabilizing props passed to memoized subtrees, stabilizing `useEffect` dependencies, or guarding heavy calculations (skip manual memoization if React 19 Compiler is active in the project).

---

## 4. TypeScript 5+ Safety

| Rule | Bad | Good |
|------|-----|------|
| No `any` | `const onChange = (e: any) => ...` | `const onChange = (e: React.ChangeEvent<HTMLInputElement>) => ...` |
| Unknown + Narrowing | `const user = response.data as User;` | `if (!isUser(response.data)) throw new ValidationError(...);` |
| Discriminated Unions | Separate booleans (`isLoading`, `isError`, `data?`) allowing impossible states | `type AsyncState<T> = { status: 'idle' \| 'loading' } \| { status: 'error'; error: string } \| { status: 'success'; data: T }` |
| No `!` Assertions | `user!.profile!.name` | `user?.profile?.name ?? UNKNOWN_LABEL` |
| Explicit Prop Contracts | Untyped props or `React.FC` hiding children intent | Named `interface ComponentProps { ... }` |

---

## 5. Security Standards (CRITICAL)

- **XSS Prevention:** Never pass unsanitized HTML to `dangerouslySetInnerHTML`. Sanitize untrusted markup with `DOMPurify.sanitize(...)` or avoid HTML injection completely.
- **No Client-Side Secrets:** Never commit API keys, tokens, or secrets in frontend source files. Variables prefixed with `VITE_*`, `NEXT_PUBLIC_*`, or `REACT_APP_*` are bundled publicly — use them **only** for public configuration (e.g., public API base URLs).
- **Safe URLs & External Links:** Validate dynamic `href` values against `javascript:` / `data:` protocol injection (allow `http:`, `https:`, `mailto:`, or relative paths), and add `rel="noopener noreferrer"` on `target="_blank"` links.
- **Iframe & Eval Safety:** Never pass untrusted input to `eval()` or `new Function()`. Sandbox untrusted `<iframe>` embeds.

---

## 6. Clean Code & Accessibility

- **Component & File Hygiene:** Keep JSX clean — extract multi-step filtering/sorting/formatting out of JSX `return` blocks into hooks or pure helpers. Do not add inline comments describing *what* code does; extract self-documenting named helpers or components instead.
- **No Magic Literals:** Extract repeated strings, statuses, timeouts, and numeric thresholds into `UPPER_SNAKE_CASE` constants or `as const` unions.
- **Explicit Boolean Rendering:** Write `{items.length > 0 && <List items={items} />}` or ternary `{items.length > 0 ? <List items={items} /> : <EmptyState />}` — never `{items.length && ...}` which renders `0`.
- **Accessibility (WCAG 2.1 AA):**
  - Use semantic HTML (`<button type="button">`, `<a>`, `<nav>`, `<main>`) instead of clickable `<div>`/`<span>`.
  - Associate every form input with a visible `<label htmlFor="...">` or `aria-label` and bind error descriptions via `aria-describedby` / `aria-invalid`.
  - Provide meaningful `alt` attributes on images (or `alt=""` for purely decorative images).
  - Support full keyboard navigation (`Tab`, `Enter`, `Escape`) on interactive controls.

---

## 7. Review Priority & Severity Matrix

| Priority | Category | Typical Severities |
|----------|----------|--------------------|
| **P1** | Security (XSS, exposed secrets, unsafe URLs, `eval`, prototype pollution) | `[CRITICAL]` |
| **P2** | Architecture & Hooks (Rules of Hooks, direct state mutation, God components, missing effect cleanup, prop drilling > 2 levels) | `[CRITICAL]` / `[MAJOR]` |
| **P3** | Performance (missing list keys, broken memoized subtrees, infinite `useEffect` loops, missing lazy loading for heavy views) | `[MAJOR]` |
| **P4** | TypeScript, Clean Code & Accessibility (`any`, blind `as`, magic literals, JSX logic, falsy `0` render, missing labels/`alt`/semantic buttons) | `[MAJOR]` / `[MINOR]` |
