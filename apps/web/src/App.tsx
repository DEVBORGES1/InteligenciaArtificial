import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AuthProvider } from './contexts/auth-provider';
import { DemoModeProvider } from './contexts/demo-mode-provider';
import { ToastProvider } from './contexts/toast-provider';
import { routes } from './routes';

const router = createBrowserRouter(routes);

export function App() {
  return (
    <AuthProvider>
      <DemoModeProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </DemoModeProvider>
    </AuthProvider>
  );
}
