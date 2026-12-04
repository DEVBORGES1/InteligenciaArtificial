import type { DbClient } from '../config/supabase.js';
import type { SourceRow } from '../types/database.js';
import type { TextChunk } from '../services/documents/chunker.js';
import { toDbAppError } from '../utils/db-error.js';

export type SourceType = 'pdf' | 'docx' | 'pptx' | 'txt' | 'md' | 'url';
export type SourceStatus = 'pending' | 'processing' | 'ready' | 'failed';

/** Fonte como a API a expõe. `storagePath` nunca é exposto. */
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
  /** Chunks with an embedding (searchable). Below chunkCount: reprocess needed. */
  embeddedCount: number;
  errorMessage: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SourceRecord = Pick<
  SourceRow,
  | 'id'
  | 'user_id'
  | 'notebook_id'
  | 'title'
  | 'type'
  | 'status'
  | 'storage_path'
  | 'original_url'
  | 'updated_at'
>;

// `embedded` counts only chunks with an embedding (filter applied in withEmbeddedFilter).
const COLUMNS =
  'id, notebook_id, title, type, status, original_url, mime_type, size_bytes, page_count, error_message, processed_at, created_at, updated_at, chunks:document_chunks(count), embedded:document_chunks(count)';
const RECORD_COLUMNS =
  'id, user_id, notebook_id, title, type, status, storage_path, original_url, updated_at';
const CHUNK_BATCH = 200;

interface SourceListRow {
  id: string;
  notebook_id: string;
  title: string;
  type: string;
  status: string;
  original_url: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  page_count: number | null;
  error_message: string | null;
  processed_at: string | null;
  created_at: string;
  updated_at: string;
  chunks: { count: number }[];
  embedded: { count: number }[];
}

function toDto(row: SourceListRow): SourceDto {
  return {
    id: row.id,
    notebookId: row.notebook_id,
    title: row.title,
    type: row.type as SourceType,
    status: row.status as SourceStatus,
    originalUrl: row.original_url,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    pageCount: row.page_count,
    chunkCount: row.chunks[0]?.count ?? 0,
    embeddedCount: row.embedded[0]?.count ?? 0,
    errorMessage: row.error_message,
    processedAt: row.processed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface NewSource {
  id: string;
  user_id: string;
  notebook_id: string;
  title: string;
  type: SourceType;
  storage_path: string | null;
  original_url: string | null;
  mime_type: string | null;
  size_bytes: number | null;
}

export type SourcePatch = Partial<
  Pick<SourceRow, 'title' | 'status' | 'error_message' | 'page_count' | 'processed_at' | 'metadata'>
>;

// Cliente do usuário em todas as operações: o RLS limita às fontes dele.
export const sourcesRepository = {
  async listByNotebook(db: DbClient, notebookId: string): Promise<SourceDto[]> {
    const { data, error } = await db
      .from('sources')
      .select(COLUMNS)
      .not('embedded.embedding', 'is', null)
      .eq('notebook_id', notebookId)
      .order('created_at', { ascending: false });
    if (error) throw toDbAppError(error);
    return data.map(toDto);
  },

  /** Sources of every notebook of the user (RLS + explicit owner filter), newest first. */
  async listAll(db: DbClient, userId: string, limit = 500): Promise<SourceDto[]> {
    const { data, error } = await db
      .from('sources')
      .select(COLUMNS)
      .not('embedded.embedding', 'is', null)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw toDbAppError(error);
    return data.map(toDto);
  },

  async findById(db: DbClient, id: string): Promise<SourceDto | null> {
    const { data, error } = await db
      .from('sources')
      .select(COLUMNS)
      .not('embedded.embedding', 'is', null)
      .eq('id', id)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toDto(data) : null;
  },

  /** Internal view, including the storage path. */
  async findRecord(db: DbClient, id: string): Promise<SourceRecord | null> {
    const { data, error } = await db
      .from('sources')
      .select(RECORD_COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data;
  },

  async create(db: DbClient, source: NewSource): Promise<SourceDto> {
    const { data, error } = await db
      .from('sources')
      .insert({ ...source, status: 'pending' })
      .select(COLUMNS)
      .not('embedded.embedding', 'is', null)
      .single();
    if (error) throw toDbAppError(error);
    return toDto(data);
  },

  async update(db: DbClient, id: string, patch: SourcePatch): Promise<SourceDto | null> {
    const { data, error } = await db
      .from('sources')
      .update(patch)
      .eq('id', id)
      .select(COLUMNS)
      .not('embedded.embedding', 'is', null)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toDto(data) : null;
  },

  /** Deletes the source (chunks go in cascade) and returns its storage path. */
  async remove(db: DbClient, id: string): Promise<{ storagePath: string | null } | null> {
    const { data, error } = await db
      .from('sources')
      .delete()
      .eq('id', id)
      .select('storage_path')
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? { storagePath: data.storage_path } : null;
  },

  async storagePathsOfNotebook(db: DbClient, notebookId: string): Promise<string[]> {
    const { data, error } = await db
      .from('sources')
      .select('storage_path')
      .eq('notebook_id', notebookId)
      .not('storage_path', 'is', null);
    if (error) throw toDbAppError(error);
    return data.map((row) => row.storage_path).filter((path): path is string => Boolean(path));
  },

  /**
   * Replaces every chunk of a source (reprocessing starts from scratch).
   * `embeddings[i]` is the pgvector text of `chunks[i]`.
   */
  async replaceChunks(
    db: DbClient,
    source: SourceRecord,
    chunks: TextChunk[],
    embeddings: string[],
  ): Promise<void> {
    if (embeddings.length !== chunks.length) throw new Error('One embedding per chunk expected');
    const removal = await db.from('document_chunks').delete().eq('source_id', source.id);
    if (removal.error) throw toDbAppError(removal.error);

    for (let start = 0; start < chunks.length; start += CHUNK_BATCH) {
      const rows = chunks.slice(start, start + CHUNK_BATCH).map((chunk, offset) => ({
        user_id: source.user_id,
        notebook_id: source.notebook_id,
        source_id: source.id,
        chunk_index: chunk.chunkIndex,
        content: chunk.content,
        token_count: chunk.tokenCount,
        page_number: chunk.pageNumber ?? null,
        slide_number: chunk.slideNumber ?? null,
        embedding: embeddings[start + offset]!,
      }));
      const { error } = await db.from('document_chunks').insert(rows);
      if (error) throw toDbAppError(error);
    }
  },
};
