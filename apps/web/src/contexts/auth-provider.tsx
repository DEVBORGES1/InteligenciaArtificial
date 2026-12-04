import type { Session } from '@supabase/supabase-js';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ROUTES } from '@/components/layout/nav-items';
import { authErrorMessage } from '@/lib/auth-errors';
import { supabase } from '@/lib/supabase';
import { AuthContext, type AuthState, type AuthStatus, type AuthUser } from './auth-context';

function toUser(session: Session | null): AuthUser | null {
  if (!session) return null;
  const { user } = session;
  const email = user.email ?? '';
  const name = user.user_metadata?.full_name;
  return {
    id: user.id,
    email,
    displayName: typeof name === 'string' && name.trim() ? name.trim() : email.split('@')[0]!,
  };
}

function requireClient() {
  if (!supabase) throw new Error('Autenticação não configurada.');
  return supabase;
}

const redirectTo = (path: string) => `${window.location.origin}${path}`;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthStatus>(supabase ? 'loading' : 'unconfigured');
  const [isPasswordRecovery, setPasswordRecovery] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    // O primeiro evento (INITIAL_SESSION) traz a sessão salva, se houver.
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      setStatus(next ? 'signed-in' : 'signed-out');
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      if (event === 'SIGNED_OUT') setPasswordRecovery(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      status,
      user: toUser(session),
      isPasswordRecovery,

      async signIn(email, password) {
        const { error } = await requireClient().auth.signInWithPassword({ email, password });
        if (error) throw new Error(authErrorMessage(error));
      },

      async signUp({ name, email, password }) {
        const { data, error } = await requireClient().auth.signUp({
          email,
          password,
          options: { data: { full_name: name }, emailRedirectTo: redirectTo(ROUTES.login) },
        });
        if (error) throw new Error(authErrorMessage(error));
        return { needsConfirmation: !data.session };
      },

      async signOut() {
        const { error } = await requireClient().auth.signOut();
        if (error) throw new Error(authErrorMessage(error));
      },

      async requestPasswordReset(email) {
        const { error } = await requireClient().auth.resetPasswordForEmail(email, {
          redirectTo: redirectTo(ROUTES.resetPassword),
        });
        if (error) throw new Error(authErrorMessage(error));
      },

      async updatePassword(password) {
        const { error } = await requireClient().auth.updateUser({ password });
        if (error) throw new Error(authErrorMessage(error));
        setPasswordRecovery(false);
      },

      async updateDisplayName(name) {
        const client = requireClient();
        const { data, error } = await client.auth.updateUser({ data: { full_name: name } });
        if (error) throw new Error(authErrorMessage(error));
        // Keep the public profile in step; the account metadata above is what the app reads.
        await client.from('profiles').update({ display_name: name }).eq('id', data.user.id);
      },
    }),
    [status, session, isPasswordRecovery],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
