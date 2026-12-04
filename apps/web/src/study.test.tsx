import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NotebookDto } from './services/notebooks';
import type { SourceDto } from './services/sources';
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

const PDF: SourceDto = {
  id: 'src-pdf',
  notebookId: 'nb-1',
  title: 'Mitose.pdf',
  type: 'pdf',
  status: 'ready',
  originalUrl: null,
  mimeType: 'application/pdf',
  sizeBytes: 100,
  pageCount: 2,
  chunkCount: 2,
  embeddedCount: 2,
  errorMessage: null,
  processedAt: '2026-12-01T10:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function setup(path: string, sources: SourceDto[] = [PDF]) {
  const api = createFakeNotebooksApi([NOTEBOOK], sources);
  vi.stubGlobal('fetch', api.fetchMock);
  return { api, ...renderApp({ path }) };
}

describe('study materials', () => {
  afterEach(() => vi.useRealTimers());

  it('generates a summary and shows the cited source', async () => {
    const { user } = setup('/cadernos/nb-1');

    await user.click(await screen.findByRole('button', { name: 'Gerar' }));
    const item = await screen.findByRole('button', { name: /^Resumo da mitose/ });
    expect(item).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/A mitose tem quatro fases/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ver fonte 1' }));
    const note = screen.getByRole('note', { name: 'Fonte 1' });
    expect(within(note).getByText(/Mitose\.pdf/)).toBeInTheDocument();
    expect(within(note).getByText(/pág\. 2/)).toBeInTheDocument();
  });

  it('exports a material through the browser print dialog', async () => {
    const print = vi.fn();
    vi.stubGlobal('print', print);
    const { user } = setup('/cadernos/nb-1');

    await user.click(await screen.findByRole('button', { name: 'Gerar' }));
    await user.click(await screen.findByRole('button', { name: 'Exportar PDF' }));

    expect(print).toHaveBeenCalledTimes(1);
    const area = document.querySelector('.print-area');
    expect(area).not.toBeNull();
    expect(area).toHaveTextContent(/A mitose tem quatro fases/);
    window.dispatchEvent(new Event('afterprint'));
    expect(document.querySelector('.print-area')).toBeNull();
  });

  it('limits a generation to the sources the user picks', async () => {
    const second: SourceDto = { ...PDF, id: 'src-2', title: 'Aula.pdf' };
    const { user, api } = setup('/cadernos/nb-1', [PDF, second]);

    const materials = within(await screen.findByRole('region', { name: 'Materiais de estudo' }));
    await user.click(await materials.findByRole('button', { name: 'Aula.pdf', pressed: false }));
    await user.click(materials.getByRole('button', { name: 'Gerar' }));
    await screen.findByRole('button', { name: /^Resumo da mitose/ });

    const post = api.fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith('/materials') && init?.method === 'POST',
    );
    expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({ sourceIds: ['src-2'] });
  });

  it('asks for a topic and shows the API error', async () => {
    const { user } = setup('/cadernos/nb-1');

    await user.selectOptions(await screen.findByLabelText('Tipo de material'), 'topic_summary');
    await user.click(screen.getByRole('button', { name: 'Gerar' }));
    expect(await screen.findByText('Informe o tópico do resumo.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Tópico'), 'falha');
    await user.click(screen.getByRole('button', { name: 'Gerar' }));
    expect(await screen.findByText('A IA não conseguiu gerar o material.')).toBeInTheDocument();
  });

  it('disables generation without processed sources', async () => {
    setup('/cadernos/nb-1', []);
    expect(await screen.findByRole('button', { name: 'Gerar' })).toBeDisabled();
  });

  it('deletes a material', async () => {
    const { user } = setup('/cadernos/nb-1');
    await user.click(await screen.findByRole('button', { name: 'Gerar' }));
    await user.click(await screen.findByRole('button', { name: /Excluir Resumo da mitose/ }));
    expect(screen.queryByRole('button', { name: /^Resumo da mitose/ })).not.toBeInTheDocument();
  });
});

describe('flashcards', () => {
  it('opens from the notebook and from the flashcards list', async () => {
    const { user } = setup('/cadernos/nb-1');
    await user.click(await screen.findByRole('link', { name: 'Flashcards' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Flashcards' }),
    ).toBeInTheDocument();
  });

  it('lists notebooks on the global page', async () => {
    const { user } = setup('/flashcards');
    await user.click(await screen.findByRole('link', { name: /Abrir flashcards/ }));
    expect(await screen.findByText('Gerar flashcards')).toBeInTheDocument();
  });

  it('generates, studies, edits and deletes cards', async () => {
    // The fake API stamps reviews at 2026-12-02 12:00; freeze "now" right after it.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-02T12:30:00Z') });
    const { user, api } = setup('/cadernos/nb-1/flashcards');

    await user.click(await screen.findByRole('button', { name: 'Gerar' }));
    expect(await screen.findByText('Pergunta 1?')).toBeInTheDocument();
    expect(screen.getAllByText(/Mitose\.pdf \(pág\. 2\)/)).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Editar cartão: Pergunta 1?' }));
    const front = screen.getByLabelText('Frente');
    await user.clear(front);
    await user.type(front, 'Nova frente');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Nova frente')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Estudar/ }));
    expect(screen.getByText('Cartão 1 de 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mostrar resposta' }));
    await user.click(screen.getByRole('button', { name: 'Difícil' }));
    expect(await screen.findByText('Cartão 2 de 2')).toBeInTheDocument();
    expect(api.flashcards[0]).toMatchObject({ reviewCount: 1, difficulty: 'hard' });
    await user.click(screen.getByRole('button', { name: 'Mostrar resposta' }));
    await user.click(screen.getByRole('button', { name: 'Fácil' }));
    expect(await screen.findByText('Revisão concluída')).toBeInTheDocument();

    // Just reviewed (and rated hard/easy): nothing is due now, but everything can be revisited.
    await user.click(screen.getByRole('button', { name: 'Ver lista' }));
    await user.click(screen.getByRole('button', { name: /^Estudar \(0 para revisar\)/ }));
    expect(await screen.findByText('Nada para revisar agora')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Revisar todos os cartões' }));
    expect(screen.getByText('Cartão 1 de 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ver lista' }));
    await user.click(screen.getByRole('button', { name: 'Excluir cartão: Pergunta 2?' }));
    expect(screen.queryByText('Pergunta 2?')).not.toBeInTheDocument();
  });

  it('shows the empty state for a notebook without cards', async () => {
    setup('/cadernos/nb-1/flashcards');
    expect(await screen.findByText('Nenhum flashcard neste caderno')).toBeInTheDocument();
  });
});
