import { env } from '../../config/env.js';
import type { DbClient } from '../../config/supabase.js';
import { notebooksRepository } from '../../repositories/notebooks.repository.js';
import { AppError } from '../../utils/app-error.js';
import { toDbAppError } from '../../utils/db-error.js';
import { embedTexts, toPgVector } from '../ai/gemini-embeddings.js';

export interface RetrievedChunk {
  chunkId: string;
  sourceId: string;
  sourceTitle: string;
  sourceType: string;
  chunkIndex: number;
  content: string;
  pageNumber: number | null;
  slideNumber: number | null;
  /** Cosine similarity, 0–1. */
  similarity: number;
}

export interface RetrieveOptions {
  /** Restrict to these sources (must belong to the notebook). */
  sourceIds?: string[] | undefined;
  limit?: number | undefined;
  minSimilarity?: number | undefined;
}

/**
 * RAG retrieval: embeds the question and returns the most similar chunks of
 * one notebook. Runs with the user's client, so RLS and the function's
 * auth.uid() filter both restrict results to the user's own data.
 */
export async function retrieveChunks(
  db: DbClient,
  notebookId: string,
  query: string,
  {
    sourceIds,
    limit = env.RAG_MATCH_COUNT,
    minSimilarity = env.RAG_MIN_SIMILARITY,
  }: RetrieveOptions = {},
): Promise<RetrievedChunk[]> {
  const notebook = await notebooksRepository.findById(db, notebookId);
  if (!notebook) throw AppError.notFound('Caderno não encontrado.');

  const { data: sources, error: sourcesError } = await db
    .from('sources')
    .select('id, title, type')
    .eq('notebook_id', notebookId);
  if (sourcesError) throw toDbAppError(sourcesError);

  const byId = new Map(sources.map((source) => [source.id, source]));
  if (sourceIds?.some((id) => !byId.has(id))) {
    throw AppError.badRequest('Selecione apenas fontes deste caderno.');
  }

  const [vector] = await embedTexts([query], 'RETRIEVAL_QUERY');
  const { data, error } = await db.rpc('match_document_chunks', {
    query_embedding: toPgVector(vector!),
    p_notebook_id: notebookId,
    ...(sourceIds && sourceIds.length > 0 && { p_source_ids: sourceIds }),
    match_count: limit,
    min_similarity: minSimilarity,
  });
  if (error) throw toDbAppError(error);

  return data.map((row) => {
    const source = byId.get(row.source_id);
    return {
      chunkId: row.id,
      sourceId: row.source_id,
      sourceTitle: source?.title ?? 'Fonte',
      sourceType: source?.type ?? 'txt',
      chunkIndex: row.chunk_index,
      content: row.content,
      pageNumber: row.page_number,
      slideNumber: row.slide_number,
      similarity: Math.round(row.similarity * 1000) / 1000,
    };
  });
}
