import { z } from 'zod';

export const sourceParamsSchema = z.object({
  id: z.uuid('Identificador de fonte inválido.'),
});

export const addUrlSourceSchema = z.strictObject({
  url: z
    .string({ error: 'Informe a URL.' })
    .trim()
    .min(1, 'Informe a URL.')
    .max(2048, 'A URL é longa demais.'),
  title: z.string().trim().max(300, 'O título deve ter no máximo 300 caracteres.').optional(),
});

export const renameSourceSchema = z.strictObject({
  title: z
    .string({ error: 'Informe um título.' })
    .trim()
    .min(1, 'Informe um título.')
    .max(300, 'O título deve ter no máximo 300 caracteres.'),
});
