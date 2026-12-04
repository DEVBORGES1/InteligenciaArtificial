import { screen, within } from '@testing-library/react';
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

function setup(path = '/simulados') {
  const api = createFakeNotebooksApi([NOTEBOOK]);
  vi.stubGlobal('fetch', api.fetchMock);
  return { api, ...renderApp({ path }) };
}

async function generate(user: ReturnType<typeof setup>['user']) {
  await user.click(await screen.findByRole('button', { name: 'Gerar simulado' }));
  await user.click(await screen.findByRole('link', { name: /Abrir Simulado de mitose/ }));
  return screen.findByRole('form', { name: 'Simulado' });
}

describe('quizzes', () => {
  it('shows the empty state and generates a quiz', async () => {
    const { user } = setup();
    expect(await screen.findByText('Nenhum simulado gerado')).toBeInTheDocument();
    await generate(user);
    expect(screen.getByText('1. Questão 1?')).toBeInTheDocument();
  });

  it('shows the API error when generation fails', async () => {
    const { user } = setup();
    await user.type(await screen.findByLabelText('Tópico (opcional)'), 'falha');
    await user.click(screen.getByRole('button', { name: 'Gerar simulado' }));
    expect(await screen.findByText('A IA não conseguiu gerar o simulado.')).toBeInTheDocument();
  });

  it('answers, gets the server grade with the key and explanation, and keeps history', async () => {
    const { user } = setup();
    const form = await generate(user);

    const submit = within(form).getByRole('button', { name: 'Enviar respostas' });
    expect(submit).toBeDisabled();

    const first = within(screen.getByText('1. Questão 1?').closest('fieldset')!);
    await user.click(first.getByRole('radio', { name: /Beta/ }));
    const second = within(screen.getByText('2. Questão 2?').closest('fieldset')!);
    await user.click(second.getByRole('radio', { name: /Alfa/ }));
    expect(screen.getByText('2 de 2 respondidas')).toBeInTheDocument();
    await user.click(submit);

    expect(await screen.findByText('Você acertou 1 de 2 (50%)')).toBeInTheDocument();
    expect(screen.getAllByText('Beta é a correta.')).toHaveLength(2);
    expect(screen.getByText('Sua resposta')).toBeInTheDocument();
    expect(screen.getAllByText(/Fonte:/)[0]).toHaveTextContent('Mitose.pdf (pág. 2)');

    await user.click(screen.getByRole('button', { name: 'Refazer' }));
    expect(await screen.findByRole('form', { name: 'Simulado' })).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /Ver resultado de 1\/2/ }));
    expect(await screen.findByText('Você acertou 1 de 2 (50%)')).toBeInTheDocument();
  });

  it('counts blank questions as not answered', async () => {
    const { user } = setup();
    const form = await generate(user);
    const first = within(screen.getByText('1. Questão 1?').closest('fieldset')!);
    await user.click(first.getByRole('radio', { name: /Beta/ }));
    await user.click(within(form).getByRole('button', { name: 'Enviar respostas' }));
    expect(await screen.findByText('Você acertou 1 de 2 (50%)')).toBeInTheDocument();
    expect(screen.getByText('Você não respondeu esta questão.')).toBeInTheDocument();
  });

  it('deletes a quiz and shows 404 for unknown ones', async () => {
    const { user } = setup();
    await generate(user);
    await user.click(screen.getByRole('button', { name: 'Excluir simulado' }));
    expect(await screen.findByText('Nenhum simulado gerado')).toBeInTheDocument();
  });

  it('shows not found for an unknown quiz', async () => {
    setup('/simulados/inexistente');
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Simulado' })).not.toBeInTheDocument();
  });
});
