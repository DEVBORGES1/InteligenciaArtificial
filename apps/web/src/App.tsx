import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { DemoModeProvider } from './contexts/demo-mode-provider';
import { ToastProvider } from './contexts/toast-provider';
import { routes } from './routes';

const router = createBrowserRouter(routes);

export function App() {
  return (
    <DemoModeProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </DemoModeProvider>
  );
}
