# React & TypeScript Coding Rules Reference

Detailed Clean Architecture, SOLID, React 18/19, TypeScript 5+, security, and accessibility rules for code generation. Canonical cross-skill standards live in [SHARED_REACT_CODING.md](SHARED_REACT_CODING.md) and [SHARED_REACT_TESTING.md](SHARED_REACT_TESTING.md).

---

## SOLID Principles in React

### Single Responsibility (SRP)

Separate network calls, business rules, and UI rendering:

```tsx
// FORBIDDEN — fetching, filtering, and large UI mixed inside one component
const OrderPage = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    fetch('/api/orders').then(r => r.json()).then(setOrders);
  }, []);
  // ... 200+ lines of JSX and transforms
};

// REQUIRED — layered separation
const OrderPage = () => {
  const state = useOrders();
  return <OrderListView state={state} />;
};
```

**Rule:** Split components exceeding 200 lines or handling multiple independent UI sections.

### Open/Closed (OCP)

Extend UI behavior via composition (`children`, slot props) or lookup maps instead of modifying core components for every new variant:

```tsx
// REQUIRED — extensible lookup map instead of switch chain
const STATUS_BADGE_CONFIG = {
  paid: { label: 'Paid', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  failed: { label: 'Failed', tone: 'danger' },
} as const;

type OrderStatus = keyof typeof STATUS_BADGE_CONFIG;
```

### Liskov Substitution (LSP)

Components extending native HTML attributes must preserve expected DOM behavior (`disabled`, `aria-*`, `className`, event handlers, `ref` where needed):

```tsx
interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
}

export const ActionButton = ({
  variant = 'primary',
  type = 'button',
  className = '',
  children,
  ...rest
}: ActionButtonProps) => (
  <button type={type} className={`btn btn-${variant} ${className}`.trim()} {...rest}>
    {children}
  </button>
);
```

### Interface Segregation (ISP)

Accept only the props a component actually reads:

```tsx
// FORBIDDEN — forces caller/tests to build entire User object for an avatar
interface UserAvatarProps {
  user: FullUserAggregate;
}

// REQUIRED — minimal contract
interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
}
```

### Dependency Inversion (DIP) vs. YAGNI

- **Boundary DIP:** Inject dependencies or isolate I/O in dedicated service adapters (`orderApi.ts`) and hooks (`useOrders.ts`) so components remain pure and testable.
- **YAGNI:** Never create single-implementation class wrappers, DI containers, or Context providers for local state shared by only 1–2 parent/child components.

---

## Composition Over Prop Drilling

Avoid passing props through 3+ intermediate components that do not consume them. Prefer JSX composition (`children`) first; reach for Context or Zustand only for true cross-cutting/app-level state:

```tsx
// GOOD — composition eliminates prop drilling without adding Context boilerplate
const DashboardLayout = ({ sidebar, content }: { sidebar: React.ReactNode; content: React.ReactNode }) => (
  <div className="layout">
    <aside>{sidebar}</aside>
    <main>{content}</main>
  </div>
);
```

---

## Service Adapter & Custom Hook Discipline

### API Adapter with `AbortSignal` and Runtime Type Guard

```tsx
export interface ApiError extends Error {
  readonly status: number;
}

function isUserList(payload: unknown): payload is readonly User[] {
  return (
    Array.isArray(payload) &&
    payload.every(
      item =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Record<string, unknown>).id === 'string' &&
        typeof (item as Record<string, unknown>).name === 'string'
    )
  );
}

export async function fetchUsers(signal?: AbortSignal): Promise<readonly User[]> {
  const response = await fetch('/api/users', { signal });
  if (!response.ok) {
    throw Object.assign(new Error(`Failed to fetch users (${response.status})`), {
      status: response.status,
    }) as ApiError;
  }
  const data: unknown = await response.json();
  if (!isUserList(data)) {
    throw new Error('Invalid user list payload received from server');
  }
  return data;
}
```

> Use the single guarded narrow helper at the API boundary so the rest of the React tree operates on verified types with zero downstream `as` assertions. Prefer `zod` / `valibot` if the project already uses a schema library.

### Custom Hook with Cleanup

```tsx
export function useUsers() {
  const [state, setState] = useState<AsyncState<User>>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    fetchUsers(controller.signal)
      .then(data => setState({ status: 'success', data }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        const message = err instanceof Error ? err.message : 'Unexpected error';
        setState({ status: 'error', message });
      });

    return () => {
      controller.abort();
    };
  }, []);

  return state;
}
```

---

## Clean Code & Security Quick Rules

| Rule | Bad | Good |
|------|-----|------|
| No Magic Literals | `if (role === 'admin')` | `const ROLE_ADMIN = 'admin' as const;` |
| No Derived State Effect | `useEffect(() => setCount(items.length), [items])` | `const count = items.length;` |
| Explicit Render Guards | `{items.length && <List />}` | `{items.length > 0 && <List />}` |
| No Inline Comments | `// sort descending` above loop | Extract `sortOrdersByNewest(orders)` |
| Safe External Links | `<a href={userUrl} target="_blank">` | Validate `https:`/`http:` + `rel="noopener noreferrer"` |
| Safe HTML | `<div dangerouslySetInnerHTML={{ __html: bio }} />` | Render plain text or sanitize with `DOMPurify.sanitize(bio)` |
| Form Accessibility | `<input placeholder="Email" />` | `<label htmlFor={id}>Email</label><input id={id} aria-invalid={Boolean(error)} />` |
