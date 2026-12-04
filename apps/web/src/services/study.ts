import { apiRequest } from './api';

export type MaterialType =
  'summary' | 'topic_summary' | 'study_guide' | 'key_concepts' | 'glossary' | 'review';

export const MATERIAL_LABEL: Record<MaterialType, string> = {
  summary: 'Resumo geral',
  topic_summary: 'Resumo por tópico',
  study_guide: 'Guia de estudos',
  key_concepts: 'Conceitos-chave',
  glossary: 'Glossário',
  review: 'Revisão final',
};

export interface MaterialReference {
  index: number;
  sourceId: string;
  sourceTitle: string;
  pageNumber: number | null;
  slideNumber: number | null;
  quote: string;
}

export interface MaterialDto {
  id: string;
  notebookId: string;
  type: MaterialType;
  title: string;
  content: {
    sections: { heading: string; text: string; references: number[] }[];
    references: MaterialReference[];
  };
  sourceIds: string[];
  createdAt: string;
}

/** Material without its content (library and "Resumos e guias" lists). */
export type MaterialSummaryDto = Omit<MaterialDto, 'content'> & { sectionCount: number };

export type Difficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Fácil',
  medium: 'Médio',
  hard: 'Difícil',
};

export interface FlashcardDto {
  id: string;
  notebookId: string;
  front: string;
  back: string;
  difficulty: Difficulty;
  references: {
    sourceId: string;
    sourceTitle: string;
    pageNumber: number | null;
    slideNumber: number | null;
  }[];
  reviewCount: number;
  lastReviewedAt: string | null;
  /** When the card is due again (ISO); null = never reviewed, due now. */
  nextReviewAt: string | null;
  createdAt: string;
}

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });
const patch = (body: unknown): RequestInit => ({ method: 'PATCH', body: JSON.stringify(body) });

export const studyApi = {
  listAllMaterials: () => apiRequest<MaterialSummaryDto[]>('/materials'),
  getMaterial: (id: string) => apiRequest<MaterialDto>(`/materials/${id}`),
  listMaterials: (notebookId: string) =>
    apiRequest<MaterialDto[]>(`/notebooks/${notebookId}/materials`),
  generateMaterial: (
    notebookId: string,
    input: { type: MaterialType; topic?: string; sourceIds?: string[] },
  ) => apiRequest<MaterialDto>(`/notebooks/${notebookId}/materials`, post(input)),
  removeMaterial: (id: string) => apiRequest<void>(`/materials/${id}`, { method: 'DELETE' }),

  listFlashcards: (notebookId: string) =>
    apiRequest<FlashcardDto[]>(`/notebooks/${notebookId}/flashcards`),
  generateFlashcards: (
    notebookId: string,
    input: { count: number; topic?: string; sourceIds?: string[] },
  ) => apiRequest<FlashcardDto[]>(`/notebooks/${notebookId}/flashcards/generate`, post(input)),
  updateFlashcard: (
    id: string,
    input: { front?: string; back?: string; difficulty?: Difficulty },
  ) => apiRequest<FlashcardDto>(`/flashcards/${id}`, patch(input)),
  reviewFlashcard: (id: string, rating?: Difficulty) =>
    apiRequest<FlashcardDto>(`/flashcards/${id}/review`, post(rating ? { rating } : {})),
  removeFlashcard: (id: string) => apiRequest<void>(`/flashcards/${id}`, { method: 'DELETE' }),
};
