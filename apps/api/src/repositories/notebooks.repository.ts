import type { DbClient } from '../config/supabase.js';
import { coverPublicUrl } from '../services/notebooks/cover-storage.js';
import { toDbAppError } from '../utils/db-error.js';

/**
 * Capa do caderno. `positionX`/`positionY` (0–100) são o object-position da
 * imagem: o arquivo original nunca é recortado.
 */
export type NotebookCoverDto =
  | {
      type: 'image';
      /** Arquivo original, como foi enviado. */
      url: string;
      /** Versão reduzida para cards (o original quando não há versão reduzida). */
      thumbUrl: string;
      /** Versão para o banner do caderno (o original quando não há versão reduzida). */
      displayUrl: string;
      positionX: number;
      positionY: number;
    }
  | { type: 'preset'; preset: string; positionX: number; positionY: number };

/** Cadernos como a API os expõe (camelCase, com resumo das fontes). */
export interface NotebookDto {
  id: string;
  title: string;
  description: string | null;
  sourceCount: number;
  sourceTypes: string[];
  cover: NotebookCoverDto | null;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotebookInput {
  title?: string;
  description?: string | null;
}

const COVER_COLUMNS =
  'cover_preset, cover_path, cover_thumb_path, cover_display_path, cover_position_x, cover_position_y';
const COLUMNS = `id, title, description, ${COVER_COLUMNS}, last_activity_at, created_at, updated_at, sources(type)`;
const MAX_NOTEBOOKS = 200;

/** Colunas da capa como estão no banco. */
export interface CoverColumns {
  cover_preset: string | null;
  cover_path: string | null;
  cover_thumb_path: string | null;
  cover_display_path: string | null;
  cover_position_x: number;
  cover_position_y: number;
}

interface NotebookRecord extends CoverColumns {
  id: string;
  title: string;
  description: string | null;
  last_activity_at: string;
  created_at: string;
  updated_at: string;
  sources: { type: string }[];
}

function toCover(row: CoverColumns): NotebookCoverDto | null {
  const position = { positionX: row.cover_position_x, positionY: row.cover_position_y };
  if (row.cover_path) {
    const url = coverPublicUrl(row.cover_path);
    return {
      type: 'image',
      url,
      thumbUrl: row.cover_thumb_path ? coverPublicUrl(row.cover_thumb_path) : url,
      displayUrl: row.cover_display_path ? coverPublicUrl(row.cover_display_path) : url,
      ...position,
    };
  }
  if (row.cover_preset) return { type: 'preset', preset: row.cover_preset, ...position };
  return null;
}

/** Caminhos no Storage dos arquivos de uma capa. */
export const coverPaths = (row: CoverColumns): string[] =>
  [row.cover_path, row.cover_thumb_path, row.cover_display_path].filter((path): path is string =>
    Boolean(path),
  );

function toDto(row: NotebookRecord): NotebookDto {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    sourceCount: row.sources.length,
    sourceTypes: [...new Set(row.sources.map((source) => source.type))].sort(),
    cover: toCover(row),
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

  /** Colunas da capa atual (`null` quando o caderno não existe ou é de outro usuário). */
  async findCover(db: DbClient, id: string): Promise<CoverColumns | null> {
    const { data, error } = await db
      .from('notebooks')
      .select(COVER_COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data;
  },

  /**
   * Troca a capa. Não conta como atividade de estudo (`last_activity_at` não muda).
   */
  async updateCover(
    db: DbClient,
    id: string,
    patch: Partial<CoverColumns>,
  ): Promise<NotebookDto | null> {
    const { data, error } = await db
      .from('notebooks')
      .update(patch)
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
