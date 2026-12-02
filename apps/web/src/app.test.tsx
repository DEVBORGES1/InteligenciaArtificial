import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from './test/render-app';

const PAGES = [
  ['/', 'Boas-vindas ao DOCSENSE AI'],
  ['/materiais', 'Meus materiais'],
  ['/flashcards', 'Flashcards'],
  ['/simulados', 'Simulados'],
  ['/desempenho', 'Desempenho'],
  ['/historico', 'Histórico'],
  ['/configuracoes', 'Configurações'],
  ['/rota-inexistente', 'Página não encontrada'],
] as const;

describe('routing', () => {
  it.each(PAGES)('renders %s with its heading', async (path, heading) => {
    renderApp({ path });
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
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
    expect(screen.getByText('Sem atividades')).toBeInTheDocument();
    expect(screen.getByText('Nenhuma questão respondida ainda')).toBeInTheDocument();
    expect(screen.queryByText('Demo')).not.toBeInTheDocument();
    expect(screen.queryByText(/Modo demonstração:/)).not.toBeInTheDocument();
  });

  it.each([
    ['/materiais', 'Sua biblioteca está vazia'],
    ['/flashcards', 'Nenhum flashcard criado'],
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
    expect(screen.getAllByText('Demo').length).toBeGreaterThanOrEqual(3);
    expect(screen.getByRole('article', { name: 'Estruturas de Dados' })).toBeInTheDocument();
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
      await screen.findByRole('heading', { level: 1, name: /Meus materiais/ }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?q=biologia');
    expect(screen.getByRole('article', { name: 'Biologia Celular' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Estruturas de Dados' })).not.toBeInTheDocument();
  });

  it('shows a no-results state that can be cleared', async () => {
    const { user } = renderApp({ path: '/materiais?q=xyz', demo: true });

    expect(await screen.findByText('Nenhum caderno encontrado')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpar filtro' }));
    expect(screen.getAllByRole('article')).toHaveLength(4);
  });
});

describe('add material dialog', () => {
  it('opens from the top bar and closes', async () => {
    const { user } = renderApp();

    // Top bar button (the dashboard empty state has a second one).
    await user.click(screen.getAllByRole('button', { name: 'Adicionar material' })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Adicionar material' });
    expect(dialog).toHaveAttribute('open');
    // Without notebooks, the dialog first asks to create one.
    expect(within(dialog).getByRole('button', { name: 'Criar caderno' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Fechar diálogo' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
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
    const { user } = renderApp({ path: '/configuracoes' });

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
    renderApp({ path: '/configuracoes' });

    expect(await screen.findByText('Online · development')).toBeInTheDocument();
    expect(screen.getByText('Não configurado')).toBeInTheDocument();
    expect(screen.getByText('Configurado')).toBeInTheDocument();
  });

  it('reports when the API is unreachable', async () => {
    renderApp({ path: '/configuracoes' });
    expect(await screen.findByText('Não foi possível conectar à API.')).toBeInTheDocument();
  });
});
