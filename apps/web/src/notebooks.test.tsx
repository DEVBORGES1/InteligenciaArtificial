import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { NotebookDto } from './services/notebooks';
import { createFakeNotebooksApi } from './test/fake-api';
import { renderApp } from './test/render-app';

const NOTEBOOK: NotebookDto = {
  id: 'nb-existing',
  title: 'Biologia celular',
  description: 'Mitose e meiose',
  sourceCount: 0,
  sourceTypes: [],
  cover: null,
  lastActivityAt: '2026-12-01T10:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function withApi(initial: NotebookDto[] = []) {
  const api = createFakeNotebooksApi(initial);
  vi.stubGlobal('fetch', api.fetchMock);
  return api;
}

describe('notebooks', () => {
  it('creates a notebook and sends the user token to the API', async () => {
    const api = withApi();
    const { user } = renderApp({ path: '/biblioteca' });

    await user.click(await screen.findByRole('button', { name: 'Novo caderno' }));
    const dialog = screen.getByRole('dialog', { name: 'Novo caderno' });
    await user.type(within(dialog).getByLabelText('Título'), '  Química orgânica ');
    await user.click(within(dialog).getByRole('button', { name: 'Criar caderno' }));

    expect(await screen.findByRole('article', { name: 'Química orgânica' })).toBeInTheDocument();
    expect(screen.getByText('Caderno criado')).toBeInTheDocument();
    expect(api.notebooks[0]).toMatchObject({ title: 'Química orgânica', description: null });

    const [, init] = api.fetchMock.mock.calls.find(([, i]) => i?.method === 'POST')!;
    expect(new Headers(init!.headers).get('Authorization')).toBe('Bearer test-token');
  });

  it('requires a title', async () => {
    const api = withApi();
    const { user } = renderApp({ path: '/biblioteca' });

    await user.click(await screen.findByRole('button', { name: 'Novo caderno' }));
    const dialog = screen.getByRole('dialog', { name: 'Novo caderno' });
    await user.click(within(dialog).getByRole('button', { name: 'Criar caderno' }));

    expect(within(dialog).getByText('Informe um título.')).toBeInTheDocument();
    expect(api.fetchMock.mock.calls.some(([, i]) => i?.method === 'POST')).toBe(false);
  });

  it('edits a notebook', async () => {
    withApi([NOTEBOOK]);
    const { user } = renderApp({ path: '/biblioteca' });

    await user.click(await screen.findByRole('button', { name: 'Editar Biologia celular' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar caderno' });
    const title = within(dialog).getByLabelText('Título');
    expect(title).toHaveValue('Biologia celular');
    await user.clear(title);
    await user.type(title, 'Biologia');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));

    expect(await screen.findByRole('article', { name: 'Biologia' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Biologia celular' })).not.toBeInTheDocument();
  });

  it('deletes a notebook after confirmation', async () => {
    const api = withApi([NOTEBOOK]);
    const { user } = renderApp({ path: '/biblioteca' });

    await user.click(await screen.findByRole('button', { name: 'Excluir Biologia celular' }));
    const dialog = screen.getByRole('dialog', { name: 'Excluir caderno?' });
    await user.click(within(dialog).getByRole('button', { name: 'Excluir caderno' }));

    expect(
      await screen.findByText('Seu primeiro caderno começa com um material'),
    ).toBeInTheDocument();
    expect(api.notebooks).toHaveLength(0);
  });

  it('shows the API error inside the dialog and keeps it open', async () => {
    const api = withApi([NOTEBOOK]);
    const { user } = renderApp({ path: '/biblioteca' });
    await screen.findByRole('article', { name: 'Biologia celular' });
    // The next request (the DELETE) fails.
    api.fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Caderno não encontrado.' } }),
        {
          status: 404,
        },
      ),
    );

    await user.click(screen.getByRole('button', { name: 'Excluir Biologia celular' }));
    const dialog = screen.getByRole('dialog', { name: 'Excluir caderno?' });
    await user.click(within(dialog).getByRole('button', { name: 'Excluir caderno' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Caderno não encontrado.');
  });

  it('offers a retry when the notebooks cannot be loaded', async () => {
    const api = createFakeNotebooksApi([NOTEBOOK]);
    let failed = false;
    // Only the first notebooks request fails (other requests run in parallel).
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
      if (!failed && /\/notebooks$/.test(new URL(String(input), 'http://localhost').pathname)) {
        failed = true;
        return Promise.reject(new TypeError('offline'));
      }
      return api.fetchMock(input, init);
    });
    const { user } = renderApp({ path: '/biblioteca' });

    expect(await screen.findByText('Não foi possível carregar seus cadernos')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('article', { name: 'Biologia celular' })).toBeInTheDocument();
  });

  it('feeds the dashboard indicators and activity from real notebooks', async () => {
    withApi([NOTEBOOK]);
    renderApp();

    const recent = await screen.findByRole('region', { name: /Cadernos recentes/ });
    expect(await within(recent).findByText('Biologia celular')).toBeInTheDocument();
    const activity = screen.getByRole('region', { name: /Atividades recentes/ });
    expect(
      await within(activity).findByRole('link', { name: /Caderno criado: Biologia celular/ }),
    ).toHaveAttribute('href', '/cadernos/nb-existing');
    expect(screen.queryByText('Demo')).not.toBeInTheDocument();
  });

  it('does not offer edit/delete on demo data, nor create while demo mode is on', async () => {
    const api = withApi();
    const { user } = renderApp({ path: '/biblioteca', demo: true });

    await screen.findByRole('article', { name: 'Estruturas de Dados' });
    expect(screen.queryByRole('button', { name: /^Editar / })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Novo caderno' }));
    expect(await screen.findByText('Modo demonstração ativo')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Novo caderno' })).not.toBeInTheDocument();
    await waitFor(() =>
      expect(api.fetchMock.mock.calls.some(([, i]) => i?.method === 'POST')).toBe(false),
    );
  });
});
