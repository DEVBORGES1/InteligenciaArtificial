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
  cover: null,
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

async function searchFor(user: ReturnType<typeof setup>['user'], text: string) {
  const panel = await screen.findByRole('region', { name: 'Fontes do caderno' });
  await within(panel).findByRole('listitem', { name: 'Mitose.pdf' });
  await user.type(within(panel).getByLabelText('Buscar nos materiais'), `${text}{Enter}`);
  return panel;
}

describe('search inside the materials', () => {
  it('finds passages with their source and page or slide', async () => {
    const { user, api } = setup();
    const panel = await searchFor(user, ' fases da mitose ');

    const results = await within(panel).findByRole('list', { name: 'Resultados da busca' });
    const items = within(results).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByText('Mitose.pdf')).toBeInTheDocument();
    expect(within(items[0]!).getByText('pág. 2')).toBeInTheDocument();
    expect(within(items[0]!).getByText('80% de similaridade')).toBeInTheDocument();
    expect(within(items[1]!).getByText('slide 1')).toBeInTheDocument();
    expect(searchCalls(api)).toEqual([{ query: 'fases da mitose' }]);

    await user.click(within(panel).getByRole('button', { name: 'Voltar às fontes' }));
    expect(within(panel).getByRole('listitem', { name: 'Mitose.pdf' })).toBeInTheDocument();
  });

  it('limits the search to the sources checked for the tutor', async () => {
    const { user, api } = setup();
    const panel = await screen.findByRole('region', { name: 'Fontes do caderno' });
    const pdf = await within(panel).findByRole('checkbox', { name: 'Usar Mitose.pdf no tutor' });

    await user.click(pdf);
    expect(pdf).toHaveAttribute('aria-checked', 'false');
    await searchFor(user, 'núcleo');

    const results = await within(panel).findByRole('list', { name: 'Resultados da busca' });
    expect(within(results).getAllByRole('listitem')).toHaveLength(1);
    expect(searchCalls(api)).toEqual([{ query: 'núcleo', sourceIds: ['src-pptx'] }]);
  });

  it('only lets indexed sources be used and flags the ones to reprocess', async () => {
    setup();
    const row = await screen.findByRole('listitem', { name: 'antigo.md' });

    expect(within(row).getByRole('checkbox', { name: 'Usar antigo.md no tutor' })).toBeDisabled();
    expect(within(row).getByText(/Indexação incompleta/)).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Reprocessar antigo.md' })).toBeInTheDocument();
  });

  it('says when nothing relevant was found', async () => {
    const { user } = setup();
    const panel = await searchFor(user, 'receita de bolo');

    expect(
      await within(panel).findByText('Nenhum trecho relevante encontrado'),
    ).toBeInTheDocument();
  });

  it('validates very short queries without calling the API', async () => {
    const { user, api } = setup();
    const panel = await searchFor(user, 'a');

    expect(within(panel).getByRole('alert')).toHaveTextContent('Digite ao menos 2 caracteres.');
    expect(searchCalls(api)).toHaveLength(0);
  });

  it('explains that there is nothing to search before sources are processed', async () => {
    const { user, api } = setup([OLD]);
    const panel = await screen.findByRole('region', { name: 'Fontes do caderno' });
    await within(panel).findByRole('listitem', { name: 'antigo.md' });

    await user.type(within(panel).getByLabelText('Buscar nos materiais'), 'mitose{Enter}');

    expect(within(panel).getByRole('alert')).toHaveTextContent(
      'Nenhuma fonte pronta para buscar ainda.',
    );
    expect(searchCalls(api)).toHaveLength(0);
  });
});
