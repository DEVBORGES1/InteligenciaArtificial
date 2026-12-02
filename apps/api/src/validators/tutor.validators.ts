import { z } from 'zod';

export const conversationParamsSchema = z.object({
  id: z.uuid('Identificador de conversa inválido.'),
});

export const createConversationSchema = z.strictObject({
  mode: z.enum(['chat', 'teacher'], { error: 'Modo inválido.' }).default('chat'),
  title: z.string().trim().min(1).max(200).optional(),
});

export const renameConversationSchema = z.strictObject({
  title: z
    .string({ error: 'Informe um título.' })
    .trim()
    .min(1, 'Informe um título.')
    .max(200, 'O título deve ter no máximo 200 caracteres.'),
});

export const askSchema = z.strictObject({
  content: z
    .string({ error: 'Escreva sua pergunta.' })
    .trim()
    .min(2, 'Escreva sua pergunta.')
    .max(2000, 'A pergunta deve ter no máximo 2000 caracteres.'),
  sourceIds: z.array(z.uuid('Fonte inválida.')).max(50).optional(),
});
