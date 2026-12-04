import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { vi } from 'vitest';
import { AuthContext, type AuthState } from '@/contexts/auth-context';
import { DemoModeProvider } from '@/contexts/demo-mode-provider';
import { ToastProvider } from '@/contexts/toast-provider';
import { routes } from '@/routes';

export const TEST_USER = { id: 'user-1', email: 'ana@example.com', displayName: 'Ana' };

/** Auth state for tests: signed in as TEST_USER unless overridden. */
export function createAuth(overrides: Partial<AuthState> = {}): AuthState {
  return {
    status: 'signed-in',
    user: TEST_USER,
    isPasswordRecovery: false,
    signIn: vi.fn().mockResolvedValue(undefined),
    signUp: vi.fn().mockResolvedValue({ needsConfirmation: true }),
    signOut: vi.fn().mockResolvedValue(undefined),
    requestPasswordReset: vi.fn().mockResolvedValue(undefined),
    updatePassword: vi.fn().mockResolvedValue(undefined),
    updateDisplayName: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

/** Renders the full app at a given URL, with demo mode on or off. */
export function renderApp({
  path = '/',
  demo = false,
  auth = createAuth(),
}: { path?: string; demo?: boolean; auth?: AuthState } = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const user = userEvent.setup();
  const view = render(
    <AuthContext value={auth}>
      <DemoModeProvider initialEnabled={demo}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </DemoModeProvider>
    </AuthContext>,
  );
  return { ...view, router, user, auth };
}
