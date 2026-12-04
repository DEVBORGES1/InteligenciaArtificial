import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { NotebookDto } from './services/notebooks';
import type { SourceDto } from './services/sources';
import { uploadSourceFile } from './lib/supabase';
import { createFakeNotebooksApi } from './test/fake-api';
import { renderApp } from './test/render-app';

const NOTEBOOK: NotebookDto = {
  id: 'nb-1',
  title: 'Citologia',
  description: 'Células e organelas',
  sourceCount: 1,
  sourceTypes: ['pdf'],
  lastActivityAt: '2026-12-01T10:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const FAILED: SourceDto = {
  id: 'src-failed',
  notebookId: 'nb-1',
  title: 'escaneado.pdf',
  type: 'pdf',
  status: 'failed',
  originalUrl: null,
  mimeType: 'application/pdf',
  sizeBytes: 2048,
  pageCount: null,
  chunkCount: 0,
  embeddedCount: 0,
  errorMessage: 'O PDF não contém texto extraível (PDFs escaneados não são suportados).',
  processedAt: null,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function setup(sources: SourceDto[] = []) {
  const api = createFakeNotebooksApi([NOTEBOOK], sources);
  vi.stubGlobal('fetch', api.fetchMock);
  return { api, ...renderApp({ path: '/cadernos/nb-1' }) };
}

const file = (name: string, content = 'conteúdo', type = 'text/plain') =>
  new File([content], name, { type });

describe('notebook page', () => {
  it('opens from the notebook card', async () => {
    vi.stubGlobal('fetch', createFakeNotebooksApi([NOTEBOOK]).fetchMock);
    const { user, router } = renderApp({ path: '/materiais' });

    await user.click(await screen.findByRole('link', { name: 'Citologia' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Citologia' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/cadernos/nb-1');
  });

  it('shows 404 for a notebook that is not the user’s', async () => {
    vi.stubGlobal('fetch', createFakeNotebooksApi([NOTEBOOK]).fetchMock);
    renderApp({ path: '/cadernos/outro' });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Página não encontrada' }),
    ).toBeInTheDocument();
  });

  it('uploads files and shows them until processing finishes', async () => {
    const { user, api } = setup();
    await screen.findByText('Nenhuma fonte neste caderno');

    await user.upload(screen.getByLabelText('Selecionar arquivos'), [
      file('Mitose.pdf', '%PDF-1', 'application/pdf'),
      file('notas.txt'),
    ]);

    const list = await screen.findByRole('list', { name: 'Envios' });
    await waitFor(() => expect(within(list).getAllByText('Enviado — processando')).toHaveLength(2));
    expect(api.sources.map((source) => source.title)).toEqual(['notas.txt', 'Mitose.pdf']);

    const row = await screen.findByRole('listitem', { name: 'Mitose.pdf' });
    // The next poll (every 2.5 s) shows the finished job.
    await waitFor(() => expect(within(row).getByText('Pronta')).toBeInTheDocument(), {
      timeout: 4000,
    });
  });

  it('sends the file straight to storage before registering it', async () => {
    const { user, api } = setup();
    await screen.findByText('Nenhuma fonte neste caderno');
    const pdf = file('aula.pdf', '%PDF-1', 'application/pdf');

    await user.upload(screen.getByLabelText('Selecionar arquivos'), pdf);

    await screen.findByRole('listitem', { name: 'aula.pdf' });
    const id = api.sources[0]!.id;
    expect(uploadSourceFile).toHaveBeenCalledWith(
      `user-1/nb-1/${id}/file.pdf`,
      pdf,
      'application/pdf',
    );
  });

  it('shows an error when the storage upload fails', async () => {
    const { user, api } = setup();
    await screen.findByText('Nenhuma fonte neste caderno');
    vi.mocked(uploadSourceFile).mockRejectedValueOnce(new Error('storage down'));

    await user.upload(
      screen.getByLabelText('Selecionar arquivos'),
      file('aula.pdf', '%PDF-1', 'application/pdf'),
    );

    expect(await screen.findByText('Não foi possível enviar o arquivo.')).toBeInTheDocument();
    expect(api.sources).toHaveLength(0);
  });

  it('rejects unsupported files before uploading', async () => {
    const { api } = setup();
    await screen.findByText('Nenhuma fonte neste caderno');
    // Like a drag and drop, which ignores the input's `accept` filter.
    const user = userEvent.setup({ applyAccept: false });

    await user.upload(
      screen.getByLabelText('Selecionar arquivos'),
      file('foto.png', 'x', 'image/png'),
    );

    expect(
      await screen.findByText('Formato não suportado. Envie PDF, DOCX, PPTX, TXT ou Markdown.'),
    ).toBeInTheDocument();
    expect(api.sources).toHaveLength(0);
  });

  it('imports a web page', async () => {
    const { user, api } = setup();
    await screen.findByText('Nenhuma fonte neste caderno');

    await user.type(
      screen.getByLabelText('Ou importe uma página da web'),
      'https://exemplo.com/artigo',
    );
    await user.click(screen.getByRole('button', { name: 'Importar' }));

    expect(
      await screen.findByRole('listitem', { name: 'https://exemplo.com/artigo' }),
    ).toBeInTheDocument();
    expect(api.sources[0]).toMatchObject({ type: 'url' });
  });

  it('validates the URL scheme', async () => {
    const { user } = setup();
    await screen.findByText('Nenhuma fonte neste caderno');

    await user.type(screen.getByLabelText('Ou importe uma página da web'), 'exemplo.com');
    await user.click(screen.getByRole('button', { name: 'Importar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('http:// ou https://');
  });

  it('shows why a source failed and reprocesses it', async () => {
    const { user, api } = setup([FAILED]);

    const row = await screen.findByRole('listitem', { name: 'escaneado.pdf' });
    expect(within(row).getByText('Falhou')).toBeInTheDocument();
    expect(within(row).getByText(/PDFs escaneados não são suportados/)).toBeInTheDocument();

    await user.click(within(row).getByRole('button', { name: 'Reprocessar escaneado.pdf' }));

    expect(await within(row).findByText('Na fila')).toBeInTheDocument();
    expect(api.sources[0]!.status).toBe('pending');
  });

  it('renames and deletes a source', async () => {
    const { user, api } = setup([FAILED]);
    const row = await screen.findByRole('listitem', { name: 'escaneado.pdf' });

    await user.click(within(row).getByRole('button', { name: 'Renomear escaneado.pdf' }));
    const rename = screen.getByRole('dialog', { name: 'Renomear fonte' });
    const title = within(rename).getByLabelText('Título');
    await user.clear(title);
    await user.type(title, 'Capítulo 1');
    await user.click(within(rename).getByRole('button', { name: 'Salvar' }));
    const renamed = await screen.findByRole('listitem', { name: 'Capítulo 1' });

    await user.click(within(renamed).getByRole('button', { name: 'Excluir Capítulo 1' }));
    const confirm = screen.getByRole('dialog', { name: 'Excluir fonte?' });
    await user.click(within(confirm).getByRole('button', { name: 'Excluir fonte' }));

    expect(await screen.findByText('Nenhuma fonte neste caderno')).toBeInTheDocument();
    expect(api.sources).toHaveLength(0);
  });

  it('returns to the library after deleting the notebook from its page', async () => {
    const { user, router } = setup();
    await screen.findByRole('heading', { level: 1, name: 'Citologia' });

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    const confirm = screen.getByRole('dialog', { name: 'Excluir caderno?' });
    await user.click(within(confirm).getByRole('button', { name: 'Excluir caderno' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/materiais'));
  });
});

describe('add material dialog', () => {
  it('uploads to the chosen notebook', async () => {
    const api = createFakeNotebooksApi([NOTEBOOK]);
    vi.stubGlobal('fetch', api.fetchMock);
    const { user } = renderApp({ path: '/materiais' });
    await screen.findByRole('article', { name: 'Citologia' });

    await user.click(screen.getAllByRole('button', { name: 'Adicionar material' })[0]!);
    const dialog = screen.getByRole('dialog', { name: 'Adicionar material' });
    expect(within(dialog).getByLabelText('Caderno')).toHaveValue('nb-1');
    await user.upload(
      within(dialog).getByLabelText('Selecionar arquivos'),
      file('aula.md', '# Aula'),
    );

    expect(await within(dialog).findByRole('link', { name: /Abrir caderno/ })).toHaveAttribute(
      'href',
      '/cadernos/nb-1',
    );
    expect(api.sources[0]).toMatchObject({ notebookId: 'nb-1', type: 'md' });
  });
});
