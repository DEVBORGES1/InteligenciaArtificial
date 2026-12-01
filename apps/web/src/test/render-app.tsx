import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { DemoModeProvider } from '@/contexts/demo-mode-provider';
import { ToastProvider } from '@/contexts/toast-provider';
import { routes } from '@/routes';

/** Renders the full app shell at a given URL, with demo mode on or off. */
export function renderApp({ path = '/', demo = false }: { path?: string; demo?: boolean } = {}) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const user = userEvent.setup();
  const view = render(
    <DemoModeProvider initialEnabled={demo}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </DemoModeProvider>,
  );
  return { ...view, router, user };
}
