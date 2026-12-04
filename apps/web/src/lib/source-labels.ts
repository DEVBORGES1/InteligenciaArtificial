import type { SourceStatus, SourceType } from '@/services/sources';

const TYPE_TAG: Record<SourceType, string> = {
  pdf: 'PDF',
  docx: 'DOCX',
  pptx: 'PPTX',
  txt: 'TXT',
  md: 'MD',
  url: 'URL',
};

/** Short monospace tag of a source type (PDF, DOCX, URL…). */
export const sourceTypeTag = (type: SourceType) => TYPE_TAG[type];

export const SOURCE_STATUS_LABEL: Record<SourceStatus, string> = {
  ready: 'Pronta',
  processing: 'Processando',
  pending: 'Na fila',
  failed: 'Falhou',
};
