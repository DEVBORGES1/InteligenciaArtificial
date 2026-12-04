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

function setup(path = '/simulados') {
  const api = createFakeNotebooksApi([NOTEBOOK]);
  vi.stubGlobal('fetch', api.fetchMock);
  return { api, ...renderApp({ path }) };
}

async function generate(user: ReturnType<typeof setup>['user'], topic?: string) {
  await user.click((await screen.findAllByRole('button', { name: 'Criar simulado' }))[0]!);
  const dialog = screen.getByRole('dialog', { name: 'Criar simulado' });
  expect(within(dialog).getByRole('radio', { name: 'Citologia' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  if (topic) await user.type(within(dialog).getByLabelText(/Tópico/), topic);
  await user.click(within(dialog).getByRole('button', { name: 'Criar simulado' }));
  return dialog;
}

async function openQuiz(user: ReturnType<typeof setup>['user']) {
  await generate(user);
  await user.click(await screen.findByRole('link', { name: 'Iniciar Simulado de mitose' }));
  return screen.findByRole('form', { name: 'Simulado' });
}

async function choose(user: ReturnType<typeof setup>['user'], option: RegExp) {
  const question = screen.getByRole('group', { name: /^Questão \d de \d/ });
  await user.click(within(question).getByRole('radio', { name: option }));
}

describe('quizzes', () => {
  it('shows the empty state and generates a quiz', async () => {
    const { user } = setup();
    expect(await screen.findByText('Nenhum simulado gerado')).toBeInTheDocument();
    await openQuiz(user);
    expect(screen.getByText('1. Questão 1?')).toBeInTheDocument();
    expect(screen.getByText(/0 de 2 respondidas/)).toBeInTheDocument();
  });

  it('shows the API error when generation fails', async () => {
    const { user } = setup();
    const dialog = await generate(user, 'falha');
    expect(
      await within(dialog).findByText('A IA não conseguiu gerar o simulado.'),
    ).toBeInTheDocument();
  });

  it('answers one question at a time, gets the server grade and keeps history', async () => {
    const { user, router } = setup();
    const form = await openQuiz(user);

    await choose(user, /^B\. Beta/);
    await user.click(within(form).getByRole('button', { name: /Próxima/ }));
    expect(screen.getByText('2. Questão 2?')).toBeInTheDocument();
    await choose(user, /^A\. Alfa/);
    expect(screen.getByText(/2 de 2 respondidas/)).toBeInTheDocument();
    expect(within(form).getByRole('button', { name: 'Questão 1, respondida' })).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: /Enviar respostas/ }));

    expect(
      await screen.findByRole('status', { name: 'Você acertou 1 de 2 (50%)' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.search).toMatch(/tentativa=att-/));
    expect(screen.getAllByText('Beta é a correta.')).toHaveLength(2);
    expect(screen.getByText('Sua resposta')).toBeInTheDocument();
    expect(screen.getAllByText(/Fonte:/)[0]).toHaveTextContent('Mitose.pdf (pág. 2)');

    await user.click(screen.getByRole('button', { name: /Refazer/ }));
    expect(await screen.findByRole('form', { name: 'Simulado' })).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Ver resultado de 1/2' }));
    expect(
      await screen.findByRole('status', { name: 'Você acertou 1 de 2 (50%)' }),
    ).toBeInTheDocument();
  });

  it('counts blank questions as not answered', async () => {
    const { user } = setup();
    const form = await openQuiz(user);
    await choose(user, /^B\. Beta/);
    await user.click(within(form).getByRole('button', { name: /Próxima/ }));
    expect(screen.getByText('1 questão em branco conta como erro')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: /Enviar respostas/ }));
    expect(
      await screen.findByRole('status', { name: 'Você acertou 1 de 2 (50%)' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Você não respondeu esta questão.')).toBeInTheDocument();
  });

  it('deletes a quiz from its page', async () => {
    const { user, router } = setup();
    const form = await openQuiz(user);
    await user.click(within(form).getByRole('button', { name: 'Excluir simulado' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Excluir simulado?' })).getByRole('button', {
        name: 'Excluir simulado',
      }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/simulados'));
    expect(await screen.findByText('Nenhum simulado gerado')).toBeInTheDocument();
  });

  it('deletes a quiz from the list', async () => {
    const { user, api } = setup();
    await generate(user);
    await user.click(await screen.findByRole('button', { name: 'Excluir Simulado de mitose' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Excluir simulado?' })).getByRole('button', {
        name: 'Excluir simulado',
      }),
    );
    expect(await screen.findByText('Nenhum simulado gerado')).toBeInTheDocument();
    expect(api.fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(true);
  });

  it('shows not found for an unknown quiz', async () => {
    setup('/simulados/inexistente');
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Simulado' })).not.toBeInTheDocument();
  });
});
