import { apiRequest } from './api';
import type { SourceType } from './sources';

export interface SearchResult {
  chunkId: string;
  sourceId: string;
  sourceTitle: string;
  sourceType: SourceType;
  chunkIndex: number;
  content: string;
  pageNumber: number | null;
  slideNumber: number | null;
  /** Cosine similarity, 0–1. */
  similarity: number;
}

export const searchApi = {
  search: (notebookId: string, query: string, sourceIds?: string[]) =>
    apiRequest<{ query: string; results: SearchResult[] }>(`/notebooks/${notebookId}/search`, {
      method: 'POST',
      body: JSON.stringify({ query, ...(sourceIds?.length && { sourceIds }) }),
    }),
};
