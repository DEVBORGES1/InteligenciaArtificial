import { screen, waitFor } from '@testing-library/react';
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
  lastActivityAt: '2026-12-01T10:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function setup(path: string) {
  const api = createFakeNotebooksApi([NOTEBOOK]);
  vi.stubGlobal('fetch', api.fetchMock);
  return { api, ...renderApp({ path }) };
}

async function takeQuiz(user: ReturnType<typeof setup>['user'], choose: RegExp) {
  await user.click(await screen.findByRole('button', { name: 'Gerar simulado' }));
  await user.click(await screen.findByRole('link', { name: /Abrir Simulado de mitose/ }));
  const radios = await screen.findAllByRole('radio', { name: choose });
  await user.click(radios[0]!);
  await user.click(screen.getByRole('button', { name: 'Enviar respostas' }));
  await screen.findByText(/Você acertou/);
}

describe('performance and dashboard from the API', () => {
  it('starts empty, then reflects real attempts, weak topics and history', async () => {
    const { user, router } = setup('/simulados');
    await takeQuiz(user, /Alfa/);

    await router.navigate('/desempenho');
    expect(await screen.findByText('Taxa de acerto')).toBeInTheDocument();
    expect((await screen.findAllByText('Mitose')).length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.getByText(/Revise/)).toBeInTheDocument());

    await router.navigate('/historico');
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
    expect(await screen.findByText('Citologia')).toBeInTheDocument();
  });
});
