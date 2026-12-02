import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { extractSource } from '../src/processors/index.js';
import { extractText } from '../src/processors/text.js';

async function zipBuffer(files: Record<string, string>): Promise<Buffer> {
  const zip = new JSZip();
  for (const [name, content] of Object.entries(files)) zip.file(name, content);
  return zip.generateAsync({ type: 'nodebuffer' });
}

const slide = (...lines: string[]) =>
  `<p:sld>${lines.map((l) => `<a:p><a:r><a:t>${l}</a:t></a:r></a:p>`).join('')}</p:sld>`;

/** Minimal valid single-page PDF containing the text "Hello PDF". */
function tinyPdf(): Buffer {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '', // stream placeholder
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  const stream = 'BT /F1 18 Tf 20 100 Td (Hello PDF) Tj ET';
  objects[3] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((obj, i) => {
    offsets.push(body.length);
    body += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => (body += `${String(o).padStart(10, '0')} 00000 n \n`));
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(body, 'latin1');
}

describe('text extractor', () => {
  it('normalizes line endings, BOM and control chars', () => {
    const result = extractText(Buffer.from('\uFEFFlinha1\r\nlinha2\u0000\n\n\n\nlinha3', 'utf8'));
    expect(result.sections).toEqual([{ text: 'linha1\nlinha2\n\nlinha3' }]);
  });

  it('rejects empty and non UTF-8 input', () => {
    expect(() => extractText(Buffer.from('   \n '))).toThrow('não contém texto');
    expect(() => extractText(Buffer.from([0xff, 0xfe, 0xfd]))).toThrow('UTF-8');
  });
});

describe('pptx extractor', () => {
  it('returns one section per slide, ordered numerically, decoding entities', async () => {
    const buffer = await zipBuffer({
      'ppt/slides/slide10.xml': slide('Dez'),
      'ppt/slides/slide2.xml': slide('Dois &amp; meio', 'linha b'),
      'ppt/slides/slide1.xml': slide('Um'),
    });
    const { sections } = await extractSource('pptx', buffer);
    expect(sections).toEqual([
      { text: 'Um', slideNumber: 1 },
      { text: 'Dois & meio\nlinha b', slideNumber: 2 },
      { text: 'Dez', slideNumber: 10 },
    ]);
  });

  it('rejects corrupt files and decks without text', async () => {
    await expect(extractSource('pptx', Buffer.from('nope'))).rejects.toMatchObject({
      statusCode: 400,
    });
    const empty = await zipBuffer({ 'ppt/slides/slide1.xml': '<p:sld></p:sld>' });
    await expect(extractSource('pptx', empty)).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe('docx extractor', () => {
  it('extracts body text', async () => {
    const buffer = await zipBuffer({
      '[Content_Types].xml':
        '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      '_rels/.rels':
        '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      'word/document.xml':
        '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Texto do docx</w:t></w:r></w:p></w:body></w:document>',
    });
    const { sections } = await extractSource('docx', buffer);
    expect(sections[0]?.text).toBe('Texto do docx');
  });

  it('rejects corrupt files', async () => {
    await expect(extractSource('docx', Buffer.from('nope'))).rejects.toMatchObject({
      statusCode: 400,
    });
  });
});

describe('pdf extractor', () => {
  it('extracts text with page number', async () => {
    const { sections } = await extractSource('pdf', tinyPdf());
    expect(sections).toHaveLength(1);
    expect(sections[0]).toMatchObject({ pageNumber: 1 });
    expect(sections[0]?.text).toContain('Hello PDF');
  });

  it('rejects corrupt files', async () => {
    await expect(extractSource('pdf', Buffer.from('not a pdf'))).rejects.toMatchObject({
      statusCode: 400,
    });
  });
});
