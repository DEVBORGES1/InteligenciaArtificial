import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ToastProvider } from '@/components/ui/Toast';
import { AppRoutes } from '@/router';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('routes', () => {
  it('renders the dashboard with the demo badge', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByText('Dados demonstrativos')).toBeInTheDocument();
  });

  it('shows an empty state on feature pages', () => {
    renderAt('/flashcards');
    expect(screen.getByRole('heading', { name: 'Nenhum flashcard ainda' })).toBeInTheDocument();
  });

  it('renders not found for unknown paths', () => {
    renderAt('/nao-existe');
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
  });

  it('navigates through the sidebar', async () => {
    renderAt('/');
    await userEvent.click(screen.getAllByRole('link', { name: 'Simulados' })[0]!);
    expect(screen.getByRole('heading', { name: 'Nenhum simulado ainda' })).toBeInTheDocument();
  });

  it('shows a toast when creating a notebook (not yet available)', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: /novo caderno/i }));
    expect(screen.getByRole('status')).toHaveTextContent('Sprint 2');
  });
});
