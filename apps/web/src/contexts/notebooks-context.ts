import { createContext } from 'react';
import type { NotebookDto, NotebookInput } from '@/services/notebooks';

export type LoadStatus = 'loading' | 'ready' | 'error';

export interface NotebooksState {
  status: LoadStatus;
  notebooks: NotebookDto[];
  errorMessage: string | null;
  reload: () => void;
  /** Refetches in the background (no loading state), e.g. after sources change. */
  refresh: () => void;
  /** As ações lançam ApiError; a lista local é atualizada após o sucesso. */
  create: (input: NotebookInput) => Promise<NotebookDto>;
  update: (id: string, input: Partial<NotebookInput>) => Promise<NotebookDto>;
  remove: (id: string) => Promise<void>;
}

export const NotebooksContext = createContext<NotebooksState | null>(null);
