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

const fileNameSchema = z
  .string({ error: 'Informe o nome do arquivo.' })
  .trim()
  .min(1, 'Informe o nome do arquivo.')
  .max(255, 'O nome do arquivo é longo demais.');

export const createUploadSchema = z.strictObject({
  fileName: fileNameSchema,
  size: z
    .number({ error: 'Informe o tamanho do arquivo.' })
    .int()
    .positive('O arquivo está vazio.'),
});

export const completeUploadSchema = z.strictObject({ fileName: fileNameSchema });

export const uploadParamsSchema = z.object({
  id: z.uuid('Identificador de caderno inválido.'),
  sourceId: z.uuid('Identificador de fonte inválido.'),
});
