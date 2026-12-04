import { z } from 'zod';

export const searchSchema = z.strictObject({
  query: z
    .string({ error: 'Digite o que você quer encontrar.' })
    .trim()
    .min(2, 'Digite ao menos 2 caracteres.')
    .max(1000, 'A busca deve ter no máximo 1000 caracteres.'),
  sourceIds: z.array(z.uuid('Fonte inválida.')).max(50).optional(),
  limit: z.number().int().min(1).max(20).optional(),
});
