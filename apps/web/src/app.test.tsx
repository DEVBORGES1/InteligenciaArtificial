import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from './test/render-app';

const PAGES = [
  ['/', /, Ana\.$/],
  ['/biblioteca', 'Biblioteca'],
  ['/materiais', 'Biblioteca'],
  ['/resumos', 'Resumos e guias'],
  ['/flashcards', 'Flashcards'],
  ['/simulados', 'Simulados'],
  ['/desempenho', 'Meu desempenho'],
  ['/historico', 'Histórico'],
  ['/configuracoes', 'Configurações'],
  ['/rota-inexistente', 'Página não encontrada'],
] as const;

describe('routing', () => {
  it.each(PAGES)('renders %s with its heading', async (path, heading) => {
    renderApp({ path });
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it('shows breadcrumbs and keeps the old materials URL working', async () => {
    const { router } = renderApp({ path: '/materiais?aba=fontes' });
    await waitFor(() => expect(router.state.location.pathname).toBe('/biblioteca'));
    expect(router.state.location.search).toBe('?aba=fontes');
    await waitFor(() =>
      expect(
        within(screen.getByRole('navigation', { name: 'Trilha de navegação' })).getByText(
          'Todas as fontes',
        ),
      ).toBeInTheDocument(),
    );
  });

  it('navigates through the sidebar and marks the active item', async () => {
    const { user } = renderApp();
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });

    await user.click(within(nav).getByRole('link', { name: 'Simulados' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Simulados' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Simulados' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute(
      'aria-current',
    );
  });
});

describe('real mode (no demo data)', () => {
  it('shows empty states and no demo markers', async () => {
    renderApp();
    expect(await screen.findByText('Nenhum caderno ainda')).toBeInTheDocument();
    expect(await screen.findByText('Sem atividades')).toBeInTheDocument();
    expect(screen.queryByText('Demo')).not.toBeInTheDocument();
    expect(screen.queryByText(/Modo demonstração:/)).not.toBeInTheDocument();
  });

  it.each([
    ['/biblioteca', 'Seu primeiro caderno começa com um material'],
    ['/resumos', 'Nenhum material gerado ainda'],
    ['/flashcards', 'Nenhum flashcard ainda'],
    ['/simulados', 'Nenhum simulado gerado'],
    ['/desempenho', 'Ainda não há dados de desempenho'],
    ['/historico', 'Nenhuma atividade registrada'],
  ])('%s shows its empty state', async (path, text) => {
    renderApp({ path });
    expect(await screen.findByText(text)).toBeInTheDocument();
  });
});

describe('demo mode', () => {
  it('labels fictitious data with a banner and badges', async () => {
    renderApp({ demo: true });
    expect(await screen.findByText(/Modo demonstração:/)).toBeInTheDocument();
    expect(screen.getAllByText('Demo').length).toBeGreaterThanOrEqual(2);
    expect((await screen.findAllByText('Estruturas de Dados')).length).toBeGreaterThan(0);
  });

  it('can be turned off from the banner', async () => {
    const { user } = renderApp({ demo: true });
    await user.click(await screen.findByRole('button', { name: 'Desativar' }));
    expect(await screen.findByText('Nenhum caderno ainda')).toBeInTheDocument();
    expect(screen.queryByText('Demo')).not.toBeInTheDocument();
  });
});

describe('search', () => {
  it('global search opens materials filtered by the query', async () => {
    const { user, router } = renderApp({ demo: true });

    await user.type(
      screen.getByRole('searchbox', { name: 'Pesquisar cadernos' }),
      'biologia{Enter}',
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: /Biblioteca/ }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?q=biologia');
    expect(screen.getByRole('article', { name: 'Biologia Celular' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Estruturas de Dados' })).not.toBeInTheDocument();
  });

  it('shows a no-results state that can be cleared', async () => {
    const { user } = renderApp({ path: '/biblioteca?q=xyz', demo: true });

    expect(await screen.findByText('Nada encontrado')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(screen.getAllByRole('article')).toHaveLength(4);
  });
});

describe('add material dialog', () => {
  it('opens from the top bar and closes', async () => {
    const { user } = renderApp();

    // Desktop top bar and mobile header both have the button.
    await user.click(screen.getAllByRole('button', { name: 'Adicionar material' })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Adicionar material' });
    expect(dialog).toHaveAttribute('open');
    // Without notebooks, the dialog first asks to create one.
    expect(within(dialog).getByRole('button', { name: 'Criar caderno' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Fechar diálogo' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Adicionar material' })).not.toBeInTheDocument(),
    );
  });
});

describe('mobile navigation', () => {
  it('opens the drawer and closes it with Escape', async () => {
    const { user } = renderApp();

    await user.click(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(screen.getByRole('dialog', { name: 'Menu' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument();
  });
});

describe('settings', () => {
  it('toggles demo mode, persists it and confirms with a toast', async () => {
    const { user } = renderApp({ path: '/configuracoes?aba=preferencias' });

    const toggle = await screen.findByRole('switch', { name: 'Modo demonstração' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(await screen.findByText('Modo demonstração ativado')).toBeInTheDocument();
    expect(screen.getByText(/Modo demonstração:/)).toBeInTheDocument();
    expect(window.localStorage.getItem('docsense:demo-mode')).toBe('on');
  });

  it('shows the real API status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: {
              status: 'ok',
              service: 'docsense-api',
              environment: 'development',
              uptimeSeconds: 1,
              timestamp: new Date().toISOString(),
              integrations: { supabase: false, gemini: true },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );
    renderApp({ path: '/configuracoes?aba=sistema' });

    expect(await screen.findByText('Online · development')).toBeInTheDocument();
    expect(screen.getByText('Não configurado')).toBeInTheDocument();
    expect(screen.getByText('Configurado')).toBeInTheDocument();
  });

  it('reports when the API is unreachable', async () => {
    renderApp({ path: '/configuracoes?aba=sistema' });
    expect(await screen.findByText('Não foi possível conectar à API.')).toBeInTheDocument();
  });

  it('shows the profile and sends a password reset link from the account tab', async () => {
    const { user, auth } = renderApp({ path: '/configuracoes' });
    expect(await screen.findByRole('tab', { name: 'Perfil' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const panel = screen.getByRole('tabpanel');
    expect(within(panel).getByText('ana@example.com')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Conta e segurança' }));
    await user.click(screen.getByRole('button', { name: 'Redefinir senha' }));
    expect(auth.requestPasswordReset).toHaveBeenCalledWith('ana@example.com');
    expect(await screen.findByText('Link enviado')).toBeInTheDocument();
  });
});
