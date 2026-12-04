import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { NotebookDto } from './services/notebooks';
import type { SourceDto } from './services/sources';
import { createFakeNotebooksApi } from './test/fake-api';
import { renderApp } from './test/render-app';

const NOTEBOOK: NotebookDto = {
  id: 'nb-1',
  title: 'Citologia',
  description: null,
  sourceCount: 3,
  sourceTypes: ['pdf', 'pptx', 'md'],
  lastActivityAt: '2026-12-01T10:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const source = (id: string, title: string, overrides: Partial<SourceDto> = {}): SourceDto => ({
  id,
  notebookId: 'nb-1',
  title,
  type: 'pdf',
  status: 'ready',
  originalUrl: null,
  mimeType: null,
  sizeBytes: 100,
  pageCount: 2,
  chunkCount: 2,
  embeddedCount: 2,
  errorMessage: null,
  processedAt: '2026-12-01T10:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...overrides,
});

const PDF = source('src-pdf', 'Mitose.pdf');
const SLIDES = source('src-pptx', 'Aula.pptx', { type: 'pptx' });
const OLD = source('src-old', 'antigo.md', { type: 'md', embeddedCount: 0, pageCount: null });

function setup(sources: SourceDto[] = [PDF, SLIDES, OLD]) {
  const api = createFakeNotebooksApi([NOTEBOOK], sources);
  vi.stubGlobal('fetch', api.fetchMock);
  return { api, ...renderApp({ path: '/cadernos/nb-1' }) };
}

const searchCalls = (api: ReturnType<typeof createFakeNotebooksApi>) =>
  api.fetchMock.mock.calls
    .filter(([url]) => String(url).endsWith('/search'))
    .map(([, init]) => JSON.parse(String(init!.body)));

describe('notebook search', () => {
  it('finds passages with their source and page or slide', async () => {
    const { user, api } = setup();

    await user.type(
      await screen.findByLabelText('O que você quer encontrar?'),
      ' fases da mitose ',
    );
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    const results = await screen.findByRole('list', { name: 'Resultados da busca' });
    const items = within(results).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByText('Mitose.pdf')).toBeInTheDocument();
    expect(within(items[0]!).getByText('pág. 2')).toBeInTheDocument();
    expect(within(items[0]!).getByText('80% de similaridade')).toBeInTheDocument();
    expect(within(items[1]!).getByText('slide 1')).toBeInTheDocument();
    expect(searchCalls(api)).toEqual([{ query: 'fases da mitose' }]);
  });

  it('limits the search to the selected sources', async () => {
    const { user, api } = setup();

    const panel = within(await screen.findByRole('region', { name: 'Buscar nos materiais' }));
    await user.click(await panel.findByRole('button', { name: 'Aula.pptx', pressed: false }));
    expect(panel.getByRole('button', { name: 'Aula.pptx' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.type(screen.getByLabelText('O que você quer encontrar?'), 'núcleo');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    const results = await screen.findByRole('list', { name: 'Resultados da busca' });
    expect(within(results).getAllByRole('listitem')).toHaveLength(1);
    expect(searchCalls(api)).toEqual([{ query: 'núcleo', sourceIds: ['src-pptx'] }]);
  });

  it('only offers indexed sources as filters and flags the ones to reprocess', async () => {
    setup();

    await screen.findByLabelText('O que você quer encontrar?');
    expect(
      screen.queryByRole('button', { name: 'antigo.md', pressed: false }),
    ).not.toBeInTheDocument();
    const row = screen.getByRole('listitem', { name: 'antigo.md' });
    expect(within(row).getByText(/Sem índice de busca/)).toBeInTheDocument();
  });

  it('says when nothing relevant was found', async () => {
    const { user } = setup();

    await user.type(await screen.findByLabelText('O que você quer encontrar?'), 'receita de bolo');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(await screen.findByText('Nenhum trecho relevante encontrado')).toBeInTheDocument();
  });

  it('validates very short queries without calling the API', async () => {
    const { user, api } = setup();

    await user.type(await screen.findByLabelText('O que você quer encontrar?'), 'a');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Digite ao menos 2 caracteres.');
    expect(searchCalls(api)).toHaveLength(0);
  });

  it('explains that there is nothing to search before sources are processed', async () => {
    setup([OLD]);
    expect(await screen.findByText('Nada para buscar ainda')).toBeInTheDocument();
  });
});
