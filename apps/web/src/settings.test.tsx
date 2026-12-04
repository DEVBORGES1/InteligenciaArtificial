import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createAuth, renderApp } from './test/render-app';

describe('settings: profile name', () => {
  it('saves a trimmed new name and confirms', async () => {
    const auth = createAuth();
    const { user } = renderApp({ path: '/configuracoes', auth });

    const save = await screen.findByRole('button', { name: 'Salvar' });
    expect(save).toBeDisabled();
    const field = screen.getByLabelText('Nome');
    await user.clear(field);
    await user.type(field, '  Ana Souza ');
    await user.click(save);

    expect(auth.updateDisplayName).toHaveBeenCalledWith('Ana Souza');
    expect(await screen.findByText('Nome atualizado')).toBeInTheDocument();
  });

  it('refuses an empty name', async () => {
    const auth = createAuth();
    const { user } = renderApp({ path: '/configuracoes', auth });

    await user.clear(await screen.findByLabelText('Nome'));
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Informe seu nome.')).toBeInTheDocument();
    expect(auth.updateDisplayName).not.toHaveBeenCalled();
  });

  it('shows the error when saving fails', async () => {
    const auth = createAuth({ updateDisplayName: vi.fn().mockRejectedValue(new Error('Falhou.')) });
    const { user } = renderApp({ path: '/configuracoes', auth });

    const field = await screen.findByLabelText('Nome');
    await user.type(field, ' X');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Falhou.')).toBeInTheDocument();
  });
});
