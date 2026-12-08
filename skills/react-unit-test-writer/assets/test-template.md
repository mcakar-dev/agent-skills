# React Test Templates

Standard templates for components, custom hooks, service adapters, and isolated factories.

---

## 1. Component Test Template (Vitest + RTL + `userEvent`)

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UserCard } from './UserCard';
import { createUser } from './testFactories';

describe('UserCard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('calls onSelect with user id when select button is clicked', async () => {
    const user = userEvent.setup();
    const targetUser = createUser({ id: 'user-42', name: 'Ada Lovelace' });
    const handleSelect = vi.fn();

    render(<UserCard user={targetUser} onSelect={handleSelect} />);
    await user.click(screen.getByRole('button', { name: /select ada lovelace/i }));

    expect(handleSelect).toHaveBeenCalledTimes(1);
    expect(handleSelect).toHaveBeenCalledWith('user-42');
  });

  it('disables selection when user account is inactive', async () => {
    const user = userEvent.setup();
    const inactiveUser = createUser({ id: 'user-99', name: 'Grace Hopper', isActive: false });
    const handleSelect = vi.fn();

    render(<UserCard user={inactiveUser} onSelect={handleSelect} />);
    const selectButton = screen.getByRole('button', { name: /select grace hopper/i });

    expect(selectButton).toBeDisabled();
    await user.click(selectButton);
    expect(handleSelect).not.toHaveBeenCalled();
  });
});
```

---

## 2. Custom Hook Test Template (`renderHook` + Async + Abort Cleanup)

```tsx
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as userApi from './userApi';
import { useUsers } from './useUsers';
import { createUser } from './testFactories';

describe('useUsers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads users and transitions from loading to success state', async () => {
    const apiUsers = [createUser({ id: '1', name: 'Alice' })];
    const expectedUsers = [createUser({ id: '1', name: 'Alice' })];
    vi.spyOn(userApi, 'fetchUsers').mockResolvedValue(apiUsers);

    const { result } = renderHook(() => useUsers());

    expect(result.current.status).toBe('loading');
    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
    expect(result.current).toEqual({ status: 'success', data: expectedUsers });
  });

  it('exposes error state when fetchUsers rejects', async () => {
    vi.spyOn(userApi, 'fetchUsers').mockRejectedValue(new Error('Network failure'));

    const { result } = renderHook(() => useUsers());

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });
    expect(result.current).toEqual({ status: 'error', message: 'Network failure' });
  });

  it('aborts pending request when hook unmounts', () => {
    let capturedSignal: AbortSignal | undefined;
    vi.spyOn(userApi, 'fetchUsers').mockImplementation((signal) => {
      capturedSignal = signal;
      return new Promise(() => undefined);
    });

    const { unmount } = renderHook(() => useUsers());
    expect(capturedSignal?.aborted).toBe(false);

    unmount();
    expect(capturedSignal?.aborted).toBe(true);
  });
});
```

---

## 3. Isolated Test Factory Pattern (`testFactories.ts`)

```tsx
import type { User } from './user.types';

export const DEFAULT_USER_ID = 'user-1';
export const DEFAULT_USER_NAME = 'Alice';
export const DEFAULT_USER_EMAIL = 'alice@example.com';

export function createUser(overrides: Partial<User> = {}): User {
  return {
    id: DEFAULT_USER_ID,
    name: DEFAULT_USER_NAME,
    email: DEFAULT_USER_EMAIL,
    isActive: true,
    ...overrides,
  };
}
```
