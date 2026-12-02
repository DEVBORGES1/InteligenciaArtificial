import { AppError } from '../utils/app-error.js';
import { extractDocx } from './docx.js';
import { extractPdf } from './pdf.js';
import { extractPptx } from './pptx.js';
import { extractText } from './text.js';
import type { ExtractionResult, SourceKind } from './types.js';

export type { ExtractedSection, ExtractionResult, SourceKind } from './types.js';

export async function extractSource(kind: SourceKind, buffer: Buffer): Promise<ExtractionResult> {
  switch (kind) {
    case 'pdf':
      return extractPdf(buffer);
    case 'docx':
      return extractDocx(buffer);
    case 'pptx':
      return extractPptx(buffer);
    case 'txt':
    case 'md':
      return extractText(buffer);
    default:
      throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Formato de arquivo não suportado.');
  }
}
