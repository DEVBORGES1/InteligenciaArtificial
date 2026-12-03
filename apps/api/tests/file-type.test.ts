import { describe, expect, it } from 'vitest';
import { detectFileType, extensionKind } from '../src/utils/file-type.js';

const PDF = Buffer.from('%PDF-1.7\n...');
const ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

describe('detectFileType', () => {
  it('accepts matching extension, MIME and signature', () => {
    expect(detectFileType('Aula 1.PDF', 'application/pdf', PDF)).toEqual({
      kind: 'pdf',
      mime: 'application/pdf',
      extension: 'pdf',
    });
    expect(detectFileType('resumo.docx', DOCX_MIME, ZIP).kind).toBe('docx');
    expect(detectFileType('notas.markdown', 'text/x-markdown', Buffer.from('# Oi')).kind).toBe(
      'md',
    );
  });

  it('accepts a generic MIME type when the content matches', () => {
    expect(detectFileType('a.pdf', 'application/octet-stream', PDF).kind).toBe('pdf');
  });

  it('rejects unsupported extensions with 415', () => {
    expect(() => detectFileType('foto.png', 'image/png', PDF)).toThrow(
      expect.objectContaining({ statusCode: 415 }),
    );
    expect(() => detectFileType('semextensao', 'application/pdf', PDF)).toThrow(
      expect.objectContaining({ statusCode: 415 }),
    );
  });

  it('rejects a declared MIME that contradicts the extension', () => {
    expect(() => detectFileType('a.pdf', 'image/png', PDF)).toThrow(
      expect.objectContaining({ statusCode: 415 }),
    );
  });

  it('rejects content that does not match the extension', () => {
    expect(() => detectFileType('a.pdf', 'application/pdf', Buffer.from('<html>'))).toThrow(
      'O conteúdo do arquivo não corresponde à extensão.',
    );
    expect(() => detectFileType('a.docx', DOCX_MIME, PDF)).toThrow(/não corresponde/);
    expect(() => detectFileType('a.txt', 'text/plain', Buffer.from([0x41, 0x00]))).toThrow(
      /não corresponde/,
    );
  });

  it('rejects empty files', () => {
    expect(() => detectFileType('a.txt', 'text/plain', Buffer.alloc(0))).toThrow(
      'O arquivo está vazio.',
    );
  });
});

describe('extensionKind', () => {
  it('maps a file name to its kind and stored extension', () => {
    expect(extensionKind('Resumo.MARKDOWN')).toEqual({
      kind: 'md',
      extension: 'md',
      mime: 'text/markdown',
    });
    expect(extensionKind('slides.pptx')).toMatchObject({ kind: 'pptx', extension: 'pptx' });
  });

  it('rejects unsupported or missing extensions with 415', () => {
    expect(() => extensionKind('foto.gif')).toThrow(expect.objectContaining({ statusCode: 415 }));
    expect(() => extensionKind('sem-extensao')).toThrow(
      expect.objectContaining({ statusCode: 415 }),
    );
  });
});
