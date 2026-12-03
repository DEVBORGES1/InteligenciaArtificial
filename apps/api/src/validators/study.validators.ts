import { z } from 'zod';
import { MATERIAL_TYPES } from '../prompts/study.js';

const sourceIds = z.array(z.uuid('Fonte inválida.')).max(50).optional();
const topic = z.string().trim().min(2).max(200);

export const idParamsSchema = z.object({ id: z.uuid('Identificador inválido.') });

export const generateMaterialSchema = z
  .strictObject({
    type: z.enum(MATERIAL_TYPES, { error: 'Tipo de material inválido.' }),
    topic: topic.optional(),
    sourceIds,
  })
  .refine((value) => value.type !== 'topic_summary' || value.topic !== undefined, {
    message: 'Informe o tópico do resumo.',
    path: ['topic'],
  });

export const generateFlashcardsSchema = z.strictObject({
  count: z.number().int().min(3).max(30).default(10),
  topic: topic.optional(),
  sourceIds,
});

export const updateFlashcardSchema = z
  .strictObject({
    front: z.string().trim().min(1, 'Informe a frente.').max(2000).optional(),
    back: z.string().trim().min(1, 'Informe o verso.').max(4000).optional(),
    difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });
