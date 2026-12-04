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

function setup(sources: SourceDto[] = [PDF], path = '/cadernos/nb-1/tutor') {
  const api = createFakeNotebooksApi([NOTEBOOK], sources);
  vi.stubGlobal('fetch', api.fetchMock);
  return { api, ...renderApp({ path }) };
}

async function startConversation(
  user: ReturnType<typeof setup>['user'],
  mode: 'Chat' | 'Professor' = 'Chat',
) {
  await user.click(await screen.findByRole('radio', { name: mode }));
  await user.click(screen.getByRole('button', { name: 'Nova conversa' }));
  return screen.findByRole('region', { name: 'Conversa com o tutor' });
}

describe('tutor', () => {
  it('opens from the notebook page', async () => {
    const { user, router } = setup([PDF], '/cadernos/nb-1');

    await user.click(await screen.findByRole('link', { name: 'Abrir tutor' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tutor de IA' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/cadernos/nb-1/tutor');
  });

  it('answers a question with cited sources and titles the conversation', async () => {
    const { user, router } = setup();
    const chat = await startConversation(user);
    expect(router.state.location.search).toMatch(/^\?c=conv-/);

    await user.type(within(chat).getByLabelText('Sua pergunta'), 'Quais são as fases da mitose?');
    await user.keyboard('{Enter}');

    const sources = await within(chat).findByRole('list', { name: 'Fontes citadas' });
    expect(within(chat).getByText('Resposta')).toHaveProperty('tagName', 'STRONG');
    expect(within(chat).getByText('primeiro ponto')).toHaveProperty('tagName', 'LI');
    expect(within(sources).getByText('Mitose.pdf')).toBeInTheDocument();
    expect(within(sources).getByText('pág. 2')).toBeInTheDocument();

    // The [1] marker opens the citation with the quoted passage.
    await user.click(within(chat).getByRole('button', { name: 'Ver fonte 1' }));
    expect(within(sources).getByText('Trecho citado de Mitose.pdf.')).toBeVisible();

    const list = screen.getByRole('list', { name: 'Conversas' });
    expect(within(list).getByText('Quais são as fases da mitose?')).toBeInTheDocument();
  });

  it('creates a conversation in teacher mode', async () => {
    const { user, api } = setup();
    const chat = await startConversation(user, 'Professor');

    expect(within(chat).getByText('Modo professor')).toBeInTheDocument();
    expect(await within(chat).findByText('Aula particular')).toBeInTheDocument();
    expect(api.conversations[0]!.mode).toBe('teacher');
  });

  it('flags answers the materials do not cover', async () => {
    const { user } = setup();
    const chat = await startConversation(user);

    await user.type(within(chat).getByLabelText('Sua pergunta'), 'receita de bolo');
    await user.click(within(chat).getByRole('button', { name: 'Enviar pergunta' }));

    expect(await within(chat).findByText(/Os materiais não cobrem/)).toBeInTheDocument();
    expect(within(chat).queryByRole('list', { name: 'Fontes citadas' })).not.toBeInTheDocument();
  });

  it('keeps the question in the box when the AI fails', async () => {
    const { user } = setup();
    const chat = await startConversation(user);
    const box = within(chat).getByLabelText('Sua pergunta');

    await user.type(box, 'pergunta com falha');
    await user.click(within(chat).getByRole('button', { name: 'Enviar pergunta' }));

    expect(await within(chat).findByRole('alert')).toHaveTextContent(
      'O tutor está indisponível no momento.',
    );
    expect(box).toHaveValue('pergunta com falha');
  });

  it('limits the answer to the selected sources', async () => {
    const slides: SourceDto = { ...PDF, id: 'src-pptx', title: 'Aula.pptx', type: 'pptx' };
    const { user, api } = setup([PDF, slides]);
    const chat = await startConversation(user);

    await user.click(within(chat).getByRole('button', { name: 'Aula.pptx' }));
    await user.type(within(chat).getByLabelText('Sua pergunta'), 'núcleo celular');
    await user.keyboard('{Enter}');
    await within(chat).findByRole('list', { name: 'Fontes citadas' });

    const ask = api.fetchMock.mock.calls.find(
      ([url, init]) => String(url).endsWith('/messages') && init?.method === 'POST',
    )!;
    expect(JSON.parse(String(ask[1]!.body))).toEqual({
      content: 'núcleo celular',
      sourceIds: ['src-pptx'],
    });
  });

  it('deletes a conversation', async () => {
    const { user, api } = setup();
    await startConversation(user);
    const list = await screen.findByRole('list', { name: 'Conversas' });

    await user.click(within(list).getByRole('button', { name: /Excluir conversa/ }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Excluir conversa?' })).getByRole('button', {
        name: 'Excluir conversa',
      }),
    );

    await waitFor(() => expect(api.conversations).toHaveLength(0));
    expect(await screen.findByText('Escolha ou comece uma conversa')).toBeInTheDocument();
  });

  it('asks for sources before the tutor can be used', async () => {
    setup([{ ...PDF, embeddedCount: 0 }]);
    expect(await screen.findByText('O tutor ainda não tem o que ler')).toBeInTheDocument();
  });
});

describe('answer rendering', () => {
  it('keeps item numbers of lists split by blank lines', async () => {
    const { AnswerText } = await import('./components/tutor/answer-text');
    const { render } = await import('@testing-library/react');
    const { container } = render(
      <AnswerText text={'1. **Mitose**: divide [1].\n\n2. **Meiose**: gametas [2].'} />,
    );

    const lists = container.querySelectorAll('ol');
    expect([...lists].map((list) => list.getAttribute('start'))).toEqual(['1', '2']);
    expect(container.querySelectorAll('strong')).toHaveLength(2);
    expect(container.querySelectorAll('button[aria-label^="Ver fonte"]')).toHaveLength(2);
  });

  it('never renders HTML coming from the model', async () => {
    const { AnswerText } = await import('./components/tutor/answer-text');
    const { render } = await import('@testing-library/react');
    const { container } = render(<AnswerText text={'<img src=x onerror="alert(1)"> texto'} />);

    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img src=x');
  });
});
