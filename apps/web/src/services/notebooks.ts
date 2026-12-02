import { apiRequest } from './api';

/** Caderno como a API retorna. */
export interface NotebookDto {
  id: string;
  title: string;
  description: string | null;
  sourceCount: number;
  sourceTypes: string[];
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotebookInput {
  title: string;
  description: string | null;
}

export const notebooksApi = {
  list: () => apiRequest<NotebookDto[]>('/notebooks'),
  create: (input: NotebookInput) =>
    apiRequest<NotebookDto>('/notebooks', { method: 'POST', body: JSON.stringify(input) }),
  update: (id: string, input: Partial<NotebookInput>) =>
    apiRequest<NotebookDto>(`/notebooks/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  remove: (id: string) => apiRequest<void>(`/notebooks/${id}`, { method: 'DELETE' }),
};
