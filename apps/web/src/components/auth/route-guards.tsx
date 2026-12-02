import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/hooks/use-auth';
import { ROUTES } from '../layout/nav-items';
import { FullScreenLoader } from './full-screen-loader';
import { SetupRequired } from './setup-required';

export interface RedirectState {
  from?: string;
}

/** Protected area: only signed-in users. Others are sent to the login page. */
export function RequireAuth() {
  const { status, isPasswordRecovery } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'unconfigured') return <SetupRequired />;
  if (status === 'signed-out') {
    const state: RedirectState = { from: `${location.pathname}${location.search}` };
    return <Navigate to={ROUTES.login} replace state={state} />;
  }
  // A recovery link opens a session; finish the password change first.
  if (isPasswordRecovery) return <Navigate to={ROUTES.resetPassword} replace />;
  return <Outlet />;
}

/** Login/sign-up pages: signed-in users go back to where they came from. */
export function PublicOnly() {
  const { status, isPasswordRecovery } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'unconfigured') return <SetupRequired />;
  if (status === 'signed-in') {
    if (isPasswordRecovery) return <Navigate to={ROUTES.resetPassword} replace />;
    const from = (location.state as RedirectState | null)?.from;
    return <Navigate to={from?.startsWith('/') ? from : ROUTES.dashboard} replace />;
  }
  return <Outlet />;
}
