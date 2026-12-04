import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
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
  cover: null,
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

async function openTools(user: ReturnType<typeof setup>['user']) {
  await user.click(await screen.findByRole('button', { name: 'Ferramentas' }));
  const tools = screen.getByRole('complementary', { name: 'Ferramentas' });
  // Tools wait for the sources to load.
  await waitFor(() =>
    expect(within(tools).getByRole('button', { name: /^Gerar resumo/ })).toBeEnabled(),
  );
  return tools;
}

describe('study tools', () => {
  it('generates a summary and opens it with the cited source', async () => {
    const { user, router } = setup('/cadernos/nb-1');
    const tools = await openTools(user);

    await user.click(within(tools).getByRole('button', { name: /^Gerar resumo/ }));

    expect(await screen.findByText('Resumo geral gerado')).toBeInTheDocument();
    const link = await within(tools).findByRole('link', {
      name: /^Resumo geral: Resumo da mitose/,
    });
    await user.click(link);

    await waitFor(() => expect(router.state.location.pathname).toBe('/resumos'));
    const reader = await screen.findByRole('article', { name: 'Resumo da mitose' });
    expect(await within(reader).findByText(/A mitose tem quatro fases/)).toBeInTheDocument();
    await user.click(within(reader).getByRole('button', { name: 'Ver fonte 1' }));
    expect(within(reader).getByText(/Prófase, metáfase, anáfase e telófase\./)).toBeVisible();
    expect(within(reader).getByText('pág. 2')).toBeInTheDocument();
  });

  it('asks for a topic and shows the API error', async () => {
    const { user } = setup('/cadernos/nb-1');
    const tools = await openTools(user);

    await user.click(within(tools).getByRole('button', { name: /^Resumo por tópico/ }));
    const generate = within(tools).getByRole('button', { name: 'Gerar' });
    expect(generate).toBeDisabled();

    await user.type(within(tools).getByLabelText('Tópico do resumo'), 'falha');
    await user.click(generate);
    expect(await screen.findByText('A IA não conseguiu gerar o material.')).toBeInTheDocument();
  });

  it('disables generation without processed sources', async () => {
    const { user } = setup('/cadernos/nb-1', []);
    await user.click(await screen.findByRole('button', { name: 'Ferramentas' }));
    const tools = screen.getByRole('complementary', { name: 'Ferramentas' });
    expect(
      await within(tools).findByText(/disponíveis quando houver ao menos uma fonte pronta/),
    ).toBeInTheDocument();
    expect(within(tools).getByRole('button', { name: /^Gerar resumo/ })).toBeDisabled();
  });

  it('deletes a material from the summaries page', async () => {
    const { user, api } = setup('/cadernos/nb-1');
    const tools = await openTools(user);
    await user.click(within(tools).getByRole('button', { name: /^Gerar resumo/ }));
    await user.click(await within(tools).findByRole('link', { name: /Resumo da mitose/ }));

    const reader = await screen.findByRole('article', { name: 'Resumo da mitose' });
    await user.click(within(reader).getByRole('button', { name: 'Excluir material' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Excluir material?' })).getByRole('button', {
        name: 'Excluir material',
      }),
    );

    expect(await screen.findByText('Nenhum material gerado ainda')).toBeInTheDocument();
    expect(api.fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(true);
  });
});

describe('flashcards', () => {
  it('opens the notebook deck from the notebook page', async () => {
    const { user, router } = setup('/cadernos/nb-1');
    await user.click(await screen.findByRole('link', { name: 'Flashcards do caderno' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Flashcards' }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?caderno=nb-1');
  });

  it('keeps the old notebook flashcards address working', async () => {
    const { router } = setup('/cadernos/nb-1/flashcards');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Flashcards' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/flashcards');
    expect(router.state.location.search).toBe('?caderno=nb-1');
  });

  it('generates, studies, edits and deletes cards', async () => {
    const { user, api } = setup('/flashcards');
    expect(await screen.findByText('Nenhum flashcard ainda')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Gerar flashcards' })[0]!);
    const dialog = screen.getByRole('dialog', { name: 'Gerar flashcards' });
    expect(within(dialog).getByRole('radio', { name: 'Citologia' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Gerar flashcards' }));
    expect(await screen.findByText('2 flashcards criados')).toBeInTheDocument();

    // Study session: new cards are due.
    expect(await screen.findByText('Cartão 1 de 2')).toBeInTheDocument();
    expect(screen.getByText('Pergunta 1?')).toBeInTheDocument();
    // The card itself flips too; this is the button below it.
    await user.click(screen.getByRole('button', { name: /^Mostrar resposta.*Espaço$/ }));
    const rating = screen.getByRole('group', { name: 'Como foi lembrar?' });
    await user.click(within(rating).getByRole('button', { name: /^Difícil/ }));
    expect(await screen.findByText('Cartão 2 de 2')).toBeInTheDocument();
    await waitFor(() =>
      expect(api.flashcards[0]).toMatchObject({ reviewCount: 1, difficulty: 'hard' }),
    );

    // Keyboard: space flips, 3 rates "easy".
    await user.keyboard(' ');
    await user.keyboard('3');
    expect(await screen.findByText('Revisão concluída')).toBeInTheDocument();
    expect(api.flashcards[1]).toMatchObject({ reviewCount: 1, difficulty: 'easy' });

    await user.click(screen.getByRole('radio', { name: 'Lista' }));
    const cards = screen.getByRole('list', { name: 'Cartões' });
    expect(within(cards).getAllByText('Mitose.pdf · pág. 2')).toHaveLength(2);

    await user.click(within(cards).getByRole('button', { name: 'Editar cartão: Pergunta 1?' }));
    const edit = screen.getByRole('dialog', { name: 'Editar cartão' });
    const front = within(edit).getByLabelText('Frente');
    await user.clear(front);
    await user.type(front, 'Nova frente');
    await user.click(within(edit).getByRole('button', { name: 'Salvar' }));
    expect(await within(cards).findByText('Nova frente')).toBeInTheDocument();

    await user.click(within(cards).getByRole('button', { name: 'Excluir cartão: Pergunta 2?' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Excluir cartão?' })).getByRole('button', {
        name: 'Excluir cartão',
      }),
    );
    await waitFor(() => expect(within(cards).queryByText('Pergunta 2?')).not.toBeInTheDocument());
    expect(api.flashcards).toHaveLength(1);
  });
});
