import mammoth from 'mammoth';
import { AppError } from '../utils/app-error.js';
import { normalizeText } from './text.js';
import type { ExtractionResult } from './types.js';

export async function extractDocx(buffer: Buffer): Promise<ExtractionResult> {
  let value: string;
  try {
    ({ value } = await mammoth.extractRawText({ buffer }));
  } catch {
    throw AppError.badRequest('Não foi possível ler o arquivo DOCX.');
  }
  const text = normalizeText(value);
  if (!text) throw AppError.badRequest('O documento não contém texto.');
  return { sections: [{ text }] };
}
