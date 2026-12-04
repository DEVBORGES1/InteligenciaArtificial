import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAuth, renderApp, TEST_USER } from './test/render-app';

const signedOut = (overrides = {}) =>
  createAuth({ status: 'signed-out', user: null, ...overrides });

describe('route protection', () => {
  it('sends signed-out visitors to the login page', async () => {
    const { router } = renderApp({ path: '/materiais', auth: signedOut() });

    expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/entrar');
    expect(router.state.location.state).toEqual({ from: '/materiais' });
  });

  it('sends signed-in users away from the login page', async () => {
    const { router } = renderApp({ path: '/entrar' });

    expect(await screen.findByRole('heading', { level: 1, name: /, Ana\.$/ })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('explains what to configure when Supabase is missing', async () => {
    renderApp({ auth: createAuth({ status: 'unconfigured', user: null }) });

    expect(await screen.findByText('Configuração necessária')).toBeInTheDocument();
    expect(screen.getByText(/VITE_SUPABASE_URL/)).toBeInTheDocument();
  });

  it('finishes a password recovery before entering the app', async () => {
    const { router } = renderApp({ auth: createAuth({ isPasswordRecovery: true }) });

    expect(await screen.findByRole('heading', { name: 'Nova senha' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/redefinir-senha');
  });
});

describe('login', () => {
  it('validates the fields before calling Supabase', async () => {
    const auth = signedOut();
    const { user } = renderApp({ path: '/entrar', auth });

    await user.click(await screen.findByRole('button', { name: 'Entrar' }));

    expect(screen.getByText('Informe seu e-mail.')).toBeInTheDocument();
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true');
    expect(auth.signIn).not.toHaveBeenCalled();
  });

  it('signs in with the trimmed e-mail', async () => {
    const auth = signedOut();
    const { user } = renderApp({ path: '/entrar', auth });

    await user.type(await screen.findByLabelText('E-mail'), '  ana@example.com ');
    await user.type(screen.getByLabelText('Senha'), 'segredo123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(auth.signIn).toHaveBeenCalledWith('ana@example.com', 'segredo123');
  });

  it('shows the error returned by Supabase', async () => {
    const auth = signedOut({
      signIn: vi.fn().mockRejectedValue(new Error('E-mail ou senha incorretos.')),
    });
    const { user } = renderApp({ path: '/entrar', auth });

    await user.type(await screen.findByLabelText('E-mail'), 'ana@example.com');
    await user.type(screen.getByLabelText('Senha'), 'errada');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });
});

describe('sign-up', () => {
  it('requires a strong password and a matching confirmation', async () => {
    const auth = signedOut();
    const { user } = renderApp({ path: '/cadastro', auth });

    await user.type(await screen.findByLabelText('Nome'), 'Ana');
    await user.type(screen.getByLabelText('E-mail'), 'ana@example.com');
    await user.type(screen.getByLabelText('Senha'), 'curta');
    await user.type(screen.getByLabelText('Confirmar senha'), 'outra');
    await user.click(screen.getByRole('button', { name: 'Criar conta grátis' }));

    expect(screen.getByText('A senha deve ter ao menos 8 caracteres.')).toBeInTheDocument();
    expect(screen.getByText('As senhas não conferem.')).toBeInTheDocument();
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('asks the user to confirm the e-mail after signing up', async () => {
    const auth = signedOut();
    const { user } = renderApp({ path: '/cadastro', auth });

    await user.type(await screen.findByLabelText('Nome'), ' Ana Souza ');
    await user.type(screen.getByLabelText('E-mail'), 'ana@example.com');
    await user.type(screen.getByLabelText('Senha'), 'senhaForte1');
    await user.type(screen.getByLabelText('Confirmar senha'), 'senhaForte1');
    await user.click(screen.getByRole('button', { name: 'Criar conta grátis' }));

    expect(await screen.findByText('Confirme seu e-mail')).toBeInTheDocument();
    expect(auth.signUp).toHaveBeenCalledWith({
      name: 'Ana Souza',
      email: 'ana@example.com',
      password: 'senhaForte1',
    });
  });
});

describe('password recovery', () => {
  it('answers the same way whether or not the account exists', async () => {
    const auth = signedOut();
    const { user } = renderApp({ path: '/recuperar-senha', auth });

    await user.type(await screen.findByLabelText('E-mail'), 'quem@example.com');
    await user.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(await screen.findByText(/Se existir uma conta com/)).toBeInTheDocument();
    expect(auth.requestPasswordReset).toHaveBeenCalledWith('quem@example.com');
  });

  it('rejects an expired recovery link', async () => {
    renderApp({ path: '/redefinir-senha', auth: signedOut() });

    expect(await screen.findByText('Link inválido ou expirado')).toBeInTheDocument();
  });

  it('saves the new password and enters the app', async () => {
    // Arrived from the recovery link; once the password is saved, recovery ends.
    const auth = createAuth();
    const { user, router } = renderApp({ path: '/redefinir-senha', auth });

    await user.type(await screen.findByLabelText('Nova senha'), 'novaSenha9');
    await user.type(screen.getByLabelText('Confirmar nova senha'), 'novaSenha9');
    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    expect(auth.updatePassword).toHaveBeenCalledWith('novaSenha9');
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});

describe('signed-in shell', () => {
  it('shows the user and signs out from the sidebar', async () => {
    const { user, auth } = renderApp();
    const nav = await screen.findByRole('navigation', { name: 'Navegação principal' });
    const sidebar = nav.closest('aside')!;

    expect(within(sidebar).getByText(TEST_USER.email)).toBeInTheDocument();
    await user.click(within(sidebar).getByRole('button', { name: 'Sair' }));

    expect(auth.signOut).toHaveBeenCalled();
  });

  it('greets the user by name', async () => {
    renderApp();
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /^(Bom dia|Boa tarde|Boa noite), Ana\.$/,
      }),
    ).toBeInTheDocument();
  });
});
