import type { DbClient } from '../config/supabase.js';
import { toDbAppError } from '../utils/db-error.js';

/** Cadernos como a API os expõe (camelCase, com resumo das fontes). */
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
  title?: string;
  description?: string | null;
}

const COLUMNS = 'id, title, description, last_activity_at, created_at, updated_at, sources(type)';
const MAX_NOTEBOOKS = 200;

interface NotebookRecord {
  id: string;
  title: string;
  description: string | null;
  last_activity_at: string;
  created_at: string;
  updated_at: string;
  sources: { type: string }[];
}

function toDto(row: NotebookRecord): NotebookDto {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    sourceCount: row.sources.length,
    sourceTypes: [...new Set(row.sources.map((source) => source.type))].sort(),
    lastActivityAt: row.last_activity_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Todas as consultas usam o cliente do usuário: o RLS garante que só os
// cadernos dele sejam lidos ou alterados.
export const notebooksRepository = {
  async list(db: DbClient): Promise<NotebookDto[]> {
    const { data, error } = await db
      .from('notebooks')
      .select(COLUMNS)
      .order('updated_at', { ascending: false })
      .limit(MAX_NOTEBOOKS);
    if (error) throw toDbAppError(error);
    return data.map(toDto);
  },

  async findById(db: DbClient, id: string): Promise<NotebookDto | null> {
    const { data, error } = await db.from('notebooks').select(COLUMNS).eq('id', id).maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toDto(data) : null;
  },

  async create(
    db: DbClient,
    userId: string,
    input: { title: string; description?: string | null },
  ): Promise<NotebookDto> {
    const { data, error } = await db
      .from('notebooks')
      .insert({ user_id: userId, title: input.title, description: input.description ?? null })
      .select(COLUMNS)
      .single();
    if (error) throw toDbAppError(error);
    return toDto(data);
  },

  async update(db: DbClient, id: string, input: NotebookInput): Promise<NotebookDto | null> {
    const { data, error } = await db
      .from('notebooks')
      .update({ ...input, last_activity_at: new Date().toISOString() })
      .eq('id', id)
      .select(COLUMNS)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toDto(data) : null;
  },

  /** Exclui o caderno e, em cascata, tudo o que pertence a ele. */
  async remove(db: DbClient, id: string): Promise<boolean> {
    const { data, error } = await db.from('notebooks').delete().eq('id', id).select('id');
    if (error) throw toDbAppError(error);
    return data.length > 0;
  },
};
