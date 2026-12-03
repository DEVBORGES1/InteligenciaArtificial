import { z } from 'zod';

export const generateQuizSchema = z.strictObject({
  count: z.number().int().min(3).max(30).default(10),
  difficulty: z.enum(['easy', 'medium', 'hard', 'mixed']).default('mixed'),
  topic: z.string().trim().min(2).max(200).optional(),
  sourceIds: z.array(z.uuid('Fonte inválida.')).max(50).optional(),
});

export const submitAttemptSchema = z.strictObject({
  answers: z
    .array(
      z.strictObject({
        questionId: z.uuid('Questão inválida.'),
        // null = deixada em branco (conta como erro).
        selectedOption: z.number().int().min(0).max(3).nullable(),
      }),
    )
    .min(1, 'Responda ao menos uma questão.')
    .max(100),
});
