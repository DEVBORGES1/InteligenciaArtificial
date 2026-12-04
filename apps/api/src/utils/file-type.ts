import { env } from '../config/env.js';
import { AppError } from './app-error.js';
import type { SourceKind } from '../processors/types.js';

interface KindInfo {
  mime: string;
  /** MIME types browsers commonly send for this extension. */
  accepted: string[];
}

const KINDS: Record<SourceKind, KindInfo> = {
  pdf: { mime: 'application/pdf', accepted: ['application/pdf', 'application/x-pdf'] },
  docx: {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    accepted: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  },
  pptx: {
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    accepted: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  },
  txt: { mime: 'text/plain', accepted: ['text/plain'] },
  md: { mime: 'text/markdown', accepted: ['text/markdown', 'text/x-markdown', 'text/plain'] },
};

const EXTENSIONS: Record<string, SourceKind> = {
  pdf: 'pdf',
  docx: 'docx',
  pptx: 'pptx',
  txt: 'txt',
  md: 'md',
  markdown: 'md',
};

// Sent when the browser does not know the type; the content check below decides.
const GENERIC_MIME = new Set(['', 'application/octet-stream']);

const unsupported = () =>
  new AppError(
    415,
    'UNSUPPORTED_MEDIA_TYPE',
    'Formato não suportado. Envie PDF, DOCX, PPTX, TXT ou Markdown.',
  );

function hasSignature(kind: SourceKind, buffer: Buffer): boolean {
  switch (kind) {
    case 'pdf':
      return buffer.subarray(0, 5).toString('latin1') === '%PDF-';
    case 'docx':
    case 'pptx':
      // Office Open XML files are ZIP archives.
      return buffer.length > 4 && buffer.readUInt32LE(0) === 0x04034b50;
    case 'txt':
    case 'md':
      return !buffer.includes(0);
  }
}

export interface DetectedFile {
  kind: SourceKind;
  mime: string;
  extension: string;
}

/** Kind, stored extension and canonical MIME from the file name alone (415 when unsupported). */
export function extensionKind(filename: string): {
  kind: SourceKind;
  extension: string;
  mime: string;
} {
  const extension = filename.split('.').pop()?.toLowerCase() ?? '';
  const kind = filename.includes('.') ? EXTENSIONS[extension] : undefined;
  if (!kind) throw unsupported();
  return { kind, extension: kind === 'md' ? 'md' : extension, mime: KINDS[kind].mime };
}

/**
 * Accepts a file only when extension, declared MIME type and actual content
 * agree. The declared type alone is never trusted.
 */
export function detectFileType(
  filename: string,
  declaredMime: string,
  buffer: Buffer,
): DetectedFile {
  const { kind, extension } = extensionKind(filename);

  const info = KINDS[kind];
  const mime = declaredMime.split(';')[0]!.trim().toLowerCase();
  if (!GENERIC_MIME.has(mime) && !info.accepted.includes(mime)) throw unsupported();

  if (buffer.length === 0) throw AppError.badRequest('O arquivo está vazio.');
  if (!hasSignature(kind, buffer)) {
    throw AppError.badRequest('O conteúdo do arquivo não corresponde à extensão.');
  }
  return { kind, mime: info.mime, extension };
}

/** 413 for files above `MAX_UPLOAD_SIZE_MB`. */
export const fileTooLarge = () =>
  new AppError(
    413,
    'PAYLOAD_TOO_LARGE',
    `O arquivo excede o limite de ${env.MAX_UPLOAD_SIZE_MB} MB.`,
  );
