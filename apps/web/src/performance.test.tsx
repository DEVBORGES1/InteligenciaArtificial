import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { NotebookDto } from './services/notebooks';
import { createFakeNotebooksApi } from './test/fake-api';
import { renderApp } from './test/render-app';

const NOTEBOOK: NotebookDto = {
  id: 'nb-1',
  title: 'Citologia',
  description: null,
  sourceCount: 1,
  sourceTypes: ['pdf'],
  cover: null,
  lastActivityAt: '2026-12-01T10:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function setup(path: string) {
  const api = createFakeNotebooksApi([NOTEBOOK]);
  vi.stubGlobal('fetch', api.fetchMock);
  return { api, ...renderApp({ path }) };
}

async function takeQuiz(user: ReturnType<typeof setup>['user'], option: RegExp) {
  await user.click((await screen.findAllByRole('button', { name: 'Criar simulado' }))[0]!);
  const dialog = screen.getByRole('dialog', { name: 'Criar simulado' });
  await user.click(within(dialog).getByRole('button', { name: 'Criar simulado' }));
  await user.click(await screen.findByRole('link', { name: 'Iniciar Simulado de mitose' }));
  await user.click(await screen.findByRole('radio', { name: option }));
  await user.click(screen.getByRole('button', { name: /Próxima/ }));
  await user.click(screen.getByRole('button', { name: /Enviar respostas/ }));
  await screen.findByRole('status', { name: /^Você acertou/ });
}

describe('performance and history from the API', () => {
  it('starts empty, then reflects real attempts, weak topics and history', async () => {
    const { user, router } = setup('/simulados');
    // Wrong answer on question 1, question 2 blank: 0%.
    await takeQuiz(user, /^A\. Alfa/);

    await router.navigate('/desempenho');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Meu desempenho' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Taxa de acerto')).toBeInTheDocument();
    expect(screen.getByText('Simulados realizados')).toBeInTheDocument();
    // A single attempt: no evolution yet, and no invented numbers.
    expect(screen.getByText('Evolução indisponível')).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'Taxa de acerto em Citologia' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect((await screen.findAllByText('Mitose')).length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.getByText('Revise Mitose')).toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Flashcards de Citologia' })).toHaveAttribute(
      'href',
      '/flashcards?caderno=nb-1',
    );

    await router.navigate('/historico');
    expect(await screen.findByText(/Simulado concluído/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Cadernos/ }));
    expect(screen.queryByText(/Simulado concluído/)).not.toBeInTheDocument();
    await user.type(screen.getByRole('searchbox', { name: 'Buscar atividade' }), 'xyz');
    expect(await screen.findByText('Nenhuma atividade encontrada')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(await screen.findByText(/Simulado concluído/)).toBeInTheDocument();
  });

  it('shows the empty state without attempts', async () => {
    setup('/desempenho');
    expect(await screen.findByText('Ainda não há dados de desempenho')).toBeInTheDocument();
  });

  it('keeps working when the aggregates request fails', async () => {
    const api = createFakeNotebooksApi([NOTEBOOK]);
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) =>
      String(input).includes('/dashboard')
        ? new Response('{}', { status: 500 })
        : api.fetchMock(input, init),
    );
    renderApp({ path: '/' });
    expect((await screen.findAllByText('Citologia')).length).toBeGreaterThan(0);
  });
});
