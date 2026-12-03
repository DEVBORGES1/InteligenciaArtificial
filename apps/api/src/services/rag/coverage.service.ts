import type { DbClient } from '../../config/supabase.js';
import { notebooksRepository } from '../../repositories/notebooks.repository.js';
import { AppError } from '../../utils/app-error.js';
import { toDbAppError } from '../../utils/db-error.js';
import type { RetrievedChunk } from './retrieval.service.js';

/** Characters of source text sent to the model for one generation (~12k tokens). */
export const COVERAGE_CHAR_BUDGET = 36_000;
/** Chunks read per source: every source is represented, however large the others are. */
const MAX_CHUNKS_PER_SOURCE = 400;

interface ChunkRow {
  id: string;
  source_id: string;
  chunk_index: number;
  content: string;
  page_number: number | null;
  slide_number: number | null;
}

/**
 * Picks `count` items spread evenly across the list, keeping order, so a long
 * notebook is covered from start to end instead of only its first pages.
 */
export function sampleEvenly<T>(items: T[], count: number): T[] {
  if (count >= items.length) return items;
  if (count <= 0) return [];
  const step = items.length / count;
  return Array.from({ length: count }, (_, i) => items[Math.floor(i * step)]!);
}

/**
 * Broad context for summaries, guides, flashcards and quizzes: unlike search,
 * it is not tied to a question. Reads the notebook's processed chunks (RLS
 * limits them to the user) and, when they exceed the budget, samples them
 * evenly. Returns chunks shaped like search results so prompts and citation
 * handling are shared.
 */
export async function loadCoverage(
  db: DbClient,
  notebookId: string,
  {
    sourceIds,
    charBudget = COVERAGE_CHAR_BUDGET,
  }: { sourceIds?: string[] | undefined; charBudget?: number } = {},
): Promise<RetrievedChunk[]> {
  const notebook = await notebooksRepository.findById(db, notebookId);
  if (!notebook) throw AppError.notFound('Caderno não encontrado.');

  const { data: sources, error: sourcesError } = await db
    .from('sources')
    .select('id, title, type')
    .eq('notebook_id', notebookId)
    .eq('status', 'ready');
  if (sourcesError) throw toDbAppError(sourcesError);

  const byId = new Map(sources.map((source) => [source.id, source]));
  if (sourceIds?.some((id) => !byId.has(id))) {
    throw AppError.badRequest('Selecione apenas fontes prontas deste caderno.');
  }
  const wanted = sourceIds && sourceIds.length > 0 ? sourceIds : [...byId.keys()];
  if (wanted.length === 0) {
    throw AppError.badRequest('Adicione e processe ao menos um material neste caderno.');
  }

  const perSource = await Promise.all(
    wanted.map(async (id) => {
      const { data, error } = await db
        .from('document_chunks')
        .select('id, source_id, chunk_index, content, page_number, slide_number')
        .eq('notebook_id', notebookId)
        .eq('source_id', id)
        .order('chunk_index', { ascending: true })
        .limit(MAX_CHUNKS_PER_SOURCE);
      if (error) throw toDbAppError(error);
      return data as ChunkRow[];
    }),
  );
  const rows = perSource.flat();
  if (rows.length === 0) {
    throw AppError.badRequest('Os materiais selecionados ainda não têm conteúdo processado.');
  }

  // Each chunk gets an equal share of the budget; the share fixes how many fit.
  const averageLength = rows.reduce((sum, row) => sum + row.content.length, 0) / rows.length;
  const fit = Math.max(1, Math.floor(charBudget / Math.max(averageLength, 1)));
  const picked = sampleEvenly(rows, fit);

  return picked.map((row) => {
    const source = byId.get(row.source_id);
    return {
      chunkId: row.id,
      sourceId: row.source_id,
      sourceTitle: source?.title ?? 'Fonte',
      sourceType: source?.type ?? 'txt',
      chunkIndex: row.chunk_index,
      content: row.content.slice(0, Math.max(500, Math.floor(charBudget / picked.length))),
      pageNumber: row.page_number,
      slideNumber: row.slide_number,
      similarity: 1,
    };
  });
}
