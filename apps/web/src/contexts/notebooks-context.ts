import { createContext } from 'react';
import type { CoverPosition, NotebookDto, NotebookInput } from '@/services/notebooks';

/** A cover change chosen in the cover dialog. */
export type CoverChange =
  /** New image: a file from the device or an image imported from a URL. */
  | ({ kind: 'file'; file: Blob; previewUrl: string; origin: 'upload' | 'url' } & CoverPosition)
  | ({ kind: 'preset'; preset: string } & CoverPosition)
  /** Only the framing of the current cover. */
  | ({ kind: 'position' } & CoverPosition)
  | { kind: 'remove' };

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
  /**
   * Saves a cover change. The new cover shows at once (optimistic) and goes
   * back to the previous one if saving fails; the error is then thrown.
   */
  saveCover: (id: string, change: CoverChange) => Promise<NotebookDto>;
}

export const NotebooksContext = createContext<NotebooksState | null>(null);
