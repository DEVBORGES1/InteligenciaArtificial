import { describe, expect, it } from 'vitest';
import { extractHtml } from '../src/processors/html.js';

describe('extractHtml', () => {
  it('extracts the main article text and title, without scripts or menus', () => {
    const paragraph = 'A mitocôndria é a organela responsável pela respiração celular. '.repeat(8);
    const html = `<!doctype html><html><head><title>Organelas | Blog</title>
      <script>alert('x')</script></head><body>
      <nav>Início Sobre Contato</nav>
      <article><h1>Organelas</h1><p>${paragraph}</p><p>${paragraph}</p></article>
      <footer>© 2026</footer></body></html>`;

    const result = extractHtml(html);

    expect(result.sections[0]!.text).toContain('A mitocôndria é a organela');
    expect(result.sections[0]!.text).not.toContain('alert');
    expect(result.title).toBeTruthy();
  });

  it('falls back to the body text for short pages', () => {
    const result = extractHtml(
      '<html><body><script>x()</script><p>Texto curto da página.</p></body></html>',
    );
    expect(result.sections[0]!.text).toBe('Texto curto da página.');
  });

  it('rejects pages without readable text', () => {
    expect(() => extractHtml('<html><body><script>x()</script></body></html>')).toThrow(
      'A página não contém texto legível.',
    );
  });
});
