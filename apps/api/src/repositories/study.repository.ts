import type { DbClient } from '../config/supabase.js';
import type { FlashcardRow, Json, StudyMaterialRow } from '../types/database.js';
import { toDbAppError } from '../utils/db-error.js';
import type { MaterialType } from '../prompts/study.js';
import { nextReviewAt } from '../services/flashcards/schedule.js';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface MaterialSection {
  heading: string;
  text: string;
  /** Numbers of `references` cited by this section. */
  references: number[];
}

export interface MaterialReference {
  index: number;
  sourceId: string;
  sourceTitle: string;
  pageNumber: number | null;
  slideNumber: number | null;
  quote: string;
}

export interface MaterialContent {
  sections: MaterialSection[];
  references: MaterialReference[];
}

export interface MaterialDto {
  id: string;
  notebookId: string;
  type: MaterialType;
  title: string;
  content: MaterialContent;
  sourceIds: string[];
  createdAt: string;
}

export interface CardReference {
  sourceId: string;
  sourceTitle: string;
  pageNumber: number | null;
  slideNumber: number | null;
}

export interface FlashcardDto {
  id: string;
  notebookId: string;
  front: string;
  back: string;
  difficulty: Difficulty;
  references: CardReference[];
  reviewCount: number;
  lastReviewedAt: string | null;
  /** When the card is due again; null when it was never reviewed (due now). */
  nextReviewAt: string | null;
  createdAt: string;
}

/** Material without its content, for lists across notebooks. */
export type MaterialSummaryDto = Omit<MaterialDto, 'content'> & { sectionCount: number };

const MATERIAL_COLUMNS = 'id, notebook_id, type, title, content, source_ids, created_at';
const CARD_COLUMNS =
  'id, notebook_id, front, back, difficulty, source_references, review_count, last_reviewed_at, created_at';

const toMaterial = (row: Omit<StudyMaterialRow, 'user_id'>): MaterialDto => ({
  id: row.id,
  notebookId: row.notebook_id,
  type: row.type as MaterialType,
  title: row.title,
  content: row.content as unknown as MaterialContent,
  sourceIds: row.source_ids,
  createdAt: row.created_at,
});

const toCard = (row: Omit<FlashcardRow, 'user_id' | 'updated_at'>): FlashcardDto => ({
  id: row.id,
  notebookId: row.notebook_id,
  front: row.front,
  back: row.back,
  difficulty: row.difficulty as Difficulty,
  references: row.source_references as unknown as CardReference[],
  reviewCount: row.review_count,
  lastReviewedAt: row.last_reviewed_at,
  nextReviewAt: nextReviewAt({
    reviewCount: row.review_count,
    lastReviewedAt: row.last_reviewed_at,
    difficulty: row.difficulty,
  }),
  createdAt: row.created_at,
});

// Cliente do usuário: o RLS limita tudo aos registros dele.
export const studyRepository = {
  async listMaterials(db: DbClient, notebookId: string): Promise<MaterialDto[]> {
    const { data, error } = await db
      .from('study_materials')
      .select(MATERIAL_COLUMNS)
      .eq('notebook_id', notebookId)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw toDbAppError(error);
    return data.map(toMaterial);
  },

  /** Latest materials of every notebook of the user (RLS + explicit owner filter). */
  async listAllMaterials(db: DbClient, userId: string, limit = 200): Promise<MaterialDto[]> {
    const { data, error } = await db
      .from('study_materials')
      .select(MATERIAL_COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw toDbAppError(error);
    return data.map(toMaterial);
  },

  async findMaterial(db: DbClient, id: string): Promise<MaterialDto | null> {
    const { data, error } = await db
      .from('study_materials')
      .select(MATERIAL_COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toMaterial(data) : null;
  },

  async createMaterial(
    db: DbClient,
    row: {
      user_id: string;
      notebook_id: string;
      type: MaterialType;
      title: string;
      content: MaterialContent;
      source_ids: string[];
    },
  ): Promise<MaterialDto> {
    const { data, error } = await db
      .from('study_materials')
      .insert({ ...row, content: row.content as unknown as NonNullable<Json> })
      .select(MATERIAL_COLUMNS)
      .single();
    if (error) throw toDbAppError(error);
    return toMaterial(data);
  },

  async removeMaterial(db: DbClient, id: string): Promise<boolean> {
    const { data, error } = await db.from('study_materials').delete().eq('id', id).select('id');
    if (error) throw toDbAppError(error);
    return data.length > 0;
  },

  async listFlashcards(db: DbClient, notebookId: string): Promise<FlashcardDto[]> {
    const { data, error } = await db
      .from('flashcards')
      .select(CARD_COLUMNS)
      .eq('notebook_id', notebookId)
      .order('created_at', { ascending: true })
      .limit(500);
    if (error) throw toDbAppError(error);
    return data.map(toCard);
  },

  async findFlashcard(db: DbClient, id: string): Promise<FlashcardDto | null> {
    const { data, error } = await db
      .from('flashcards')
      .select(CARD_COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toCard(data) : null;
  },

  async createFlashcards(
    db: DbClient,
    rows: {
      user_id: string;
      notebook_id: string;
      front: string;
      back: string;
      difficulty: Difficulty;
      source_references: CardReference[];
    }[],
  ): Promise<FlashcardDto[]> {
    if (rows.length === 0) return [];
    const { data, error } = await db
      .from('flashcards')
      .insert(
        rows.map((row) => ({
          ...row,
          source_references: row.source_references as unknown as NonNullable<Json>,
        })),
      )
      .select(CARD_COLUMNS);
    if (error) throw toDbAppError(error);
    return data.map(toCard);
  },

  async updateFlashcard(
    db: DbClient,
    id: string,
    patch: Partial<
      Pick<FlashcardRow, 'front' | 'back' | 'difficulty' | 'review_count' | 'last_reviewed_at'>
    >,
  ): Promise<FlashcardDto | null> {
    const { data, error } = await db
      .from('flashcards')
      .update(patch)
      .eq('id', id)
      .select(CARD_COLUMNS)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toCard(data) : null;
  },

  async removeFlashcard(db: DbClient, id: string): Promise<boolean> {
    const { data, error } = await db.from('flashcards').delete().eq('id', id).select('id');
    if (error) throw toDbAppError(error);
    return data.length > 0;
  },
};
