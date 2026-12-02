import { apiRequest } from './api';

export type SourceType = 'pdf' | 'docx' | 'pptx' | 'txt' | 'md' | 'url';
export type SourceStatus = 'pending' | 'processing' | 'ready' | 'failed';

export interface SourceDto {
  id: string;
  notebookId: string;
  title: string;
  type: SourceType;
  status: SourceStatus;
  originalUrl: string | null;
  mimeType: string | null;
  sizeBytes: number | null;
  pageCount: number | null;
  chunkCount: number;
  /** Chunks with an embedding. Below chunkCount: the source needs reprocessing to be searchable. */
  embeddedCount: number;
  errorMessage: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export const sourcesApi = {
  list: (notebookId: string) => apiRequest<SourceDto[]>(`/notebooks/${notebookId}/sources`),
  upload: (notebookId: string, file: File) => {
    const body = new FormData();
    body.append('file', file);
    return apiRequest<SourceDto>(`/notebooks/${notebookId}/sources`, { method: 'POST', body });
  },
  addUrl: (notebookId: string, url: string) =>
    apiRequest<SourceDto>(`/notebooks/${notebookId}/sources/url`, {
      method: 'POST',
      body: JSON.stringify({ url }),
    }),
  rename: (id: string, title: string) =>
    apiRequest<SourceDto>(`/sources/${id}`, { method: 'PATCH', body: JSON.stringify({ title }) }),
  remove: (id: string) => apiRequest<void>(`/sources/${id}`, { method: 'DELETE' }),
  reprocess: (id: string) => apiRequest<SourceDto>(`/sources/${id}/reprocess`, { method: 'POST' }),
};

export const ACCEPTED_EXTENSIONS = ['pdf', 'docx', 'pptx', 'txt', 'md', 'markdown'];
export const MAX_UPLOAD_MB = 20;

/** Quick client-side check; the API validates again (type, content and size). */
export function validateFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!file.name.includes('.') || !ACCEPTED_EXTENSIONS.includes(extension)) {
    return 'Formato não suportado. Envie PDF, DOCX, PPTX, TXT ou Markdown.';
  }
  if (file.size === 0) return 'O arquivo está vazio.';
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    return `O arquivo excede o limite de ${MAX_UPLOAD_MB} MB.`;
  }
  return null;
}

export const isInProgress = (source: SourceDto) =>
  source.status === 'pending' || source.status === 'processing';

export const needsReindex = (source: SourceDto) =>
  source.status === 'ready' && source.embeddedCount < source.chunkCount;

/** Sources that can be searched or used by the tutor (processed and indexed). */
export const searchableSources = (sources: SourceDto[]) =>
  sources.filter((source) => source.status === 'ready' && source.embeddedCount > 0);
