import { createContext } from 'react';

export type AuthStatus = 'loading' | 'signed-in' | 'signed-out' | 'unconfigured';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  /** Sessão aberta por um link de redefinição de senha. */
  isPasswordRecovery: boolean;
  /** As ações lançam Error com mensagem em português, pronta para exibição. */
  signIn: (email: string, password: string) => Promise<void>;
  /** `needsConfirmation`: o usuário precisa confirmar o e-mail antes de entrar. */
  signUp: (input: SignUpInput) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  /** Altera o nome exibido (metadados da conta e perfil). */
  updateDisplayName: (name: string) => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);
