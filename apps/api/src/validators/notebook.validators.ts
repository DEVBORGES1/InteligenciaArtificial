import { z } from 'zod';

const title = z
  .string({ error: 'Informe um título.' })
  .trim()
  .min(1, 'Informe um título.')
  .max(200, 'O título deve ter no máximo 200 caracteres.');

// Descrição vazia vira null (remove a descrição).
const description = z
  .string()
  .trim()
  .max(2000, 'A descrição deve ter no máximo 2000 caracteres.')
  .transform((value) => (value === '' ? null : value))
  .nullable();

export const createNotebookSchema = z.strictObject({
  title,
  description: description.optional(),
});

export const updateNotebookSchema = z
  .strictObject({
    title: title.optional(),
    description: description.optional(),
  })
  .refine((value) => value.title !== undefined || value.description !== undefined, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export const notebookParamsSchema = z.object({
  id: z.uuid('Identificador de caderno inválido.'),
});
