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

// -----------------------------------------------------------------------------
// Capas
// -----------------------------------------------------------------------------

/** Capas predefinidas oferecidas pelo DOCSENSE (arquivos em apps/web/public/covers). */
export const COVER_PRESETS = [
  'brasa',
  'grafite',
  'aurora',
  'duna',
  'oceano',
  'floresta',
  'malha',
  'nebulosa',
] as const;

const position = (axis: string) =>
  z
    .number({ error: `Informe a posição ${axis} da capa.` })
    .finite()
    .min(0, 'A posição da capa vai de 0 a 100.')
    .max(100, 'A posição da capa vai de 0 a 100.')
    .transform((value) => Math.round(value * 10) / 10);

const coverPosition = {
  positionX: position('horizontal').default(50),
  positionY: position('vertical').default(50),
};

export const coverUploadSchema = z.strictObject({
  contentType: z.string({ error: 'Informe o tipo da imagem.' }).trim().min(1).max(100),
  size: z.number({ error: 'Informe o tamanho da imagem.' }).int().positive('O arquivo está vazio.'),
});

export const completeCoverUploadSchema = z.strictObject({
  extension: z.enum(['jpg', 'png', 'webp'], { error: 'Formato não suportado.' }),
  ...coverPosition,
});

export const coverUploadParamsSchema = z.object({
  id: z.uuid('Identificador de caderno inválido.'),
  uploadId: z.uuid('Identificador de envio inválido.'),
});

export const presetCoverSchema = z.strictObject({
  preset: z.enum(COVER_PRESETS, { error: 'Capa predefinida desconhecida.' }),
  ...coverPosition,
});

export const coverPositionSchema = z.strictObject({
  positionX: position('horizontal'),
  positionY: position('vertical'),
});

export const importCoverSchema = z.strictObject({
  url: z
    .string({ error: 'Informe a URL da imagem.' })
    .trim()
    .min(1, 'Informe a URL da imagem.')
    .max(2048, 'A URL é longa demais.'),
});
