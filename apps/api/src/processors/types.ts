/** One extracted unit of a source (a PDF page, a slide, a document body...). */
export interface ExtractedSection {
  text: string;
  pageNumber?: number;
  slideNumber?: number;
}

export interface ExtractionResult {
  sections: ExtractedSection[];
}

export type SourceKind = 'pdf' | 'docx' | 'pptx' | 'txt' | 'md';
