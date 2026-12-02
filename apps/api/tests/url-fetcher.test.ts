import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fetchPublicPage, publicOnlyLookup } from '../src/services/sources/url-fetcher.js';
import { assertPublicHttpUrl } from '../src/utils/url-guard.js';

// A local server plays the public site. Validation treats "site.test" as public
// and "intranet.test" as private; the lookup sends site.test to the local server.
let server: Server;
let port = 0;
const routes: Record<string, (res: ServerResponse) => void> = {
  '/artigo': (res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<p>Olá</p>');
  },
  '/curto': (res) => {
    res.writeHead(302, { location: 'http://intranet.test/admin' });
    res.end();
  },
  '/a': (res) => {
    res.writeHead(301, { location: '/b' });
    res.end();
  },
  '/b': (res) => {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('texto');
  },
  '/doc.pdf': (res) => {
    res.writeHead(200, { 'content-type': 'application/pdf' });
    res.end('%PDF');
  },
  '/grande': (res) => {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('x'.repeat(5 * 1024 * 1024 + 1));
  },
  '/x': (res) => {
    res.writeHead(404);
    res.end('não');
  },
};

beforeAll(async () => {
  server = createServer((req, res) => (routes[req.url ?? ''] ?? routes['/x']!)(res));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = (server.address() as AddressInfo).port;
});
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

const options = {
  validate: (url: string) =>
    assertPublicHttpUrl(url, async (host) => [
      host === 'intranet.test' ? '10.0.0.5' : '93.184.216.34',
    ]),
  lookup: ((_host: string, _opts: unknown, callback: (...args: unknown[]) => void) =>
    callback(null, [{ address: '127.0.0.1', family: 4 }])) as never,
};
const site = (path: string) => `http://site.test:${port}${path}`;

describe('fetchPublicPage', () => {
  it('downloads an HTML page', async () => {
    expect(await fetchPublicPage(site('/artigo'), options)).toEqual({
      url: site('/artigo'),
      contentType: 'text/html',
      body: '<p>Olá</p>',
    });
  });

  it('re-validates every redirect and blocks private targets', async () => {
    await expect(fetchPublicPage(site('/curto'), options)).rejects.toThrow(
      'Endereço não permitido.',
    );
  });

  it('follows public redirects', async () => {
    expect((await fetchPublicPage(site('/a'), options)).url).toBe(site('/b'));
  });

  it('rejects non-text content', async () => {
    await expect(fetchPublicPage(site('/doc.pdf'), options)).rejects.toMatchObject({
      statusCode: 415,
    });
  });

  it('rejects pages above the size limit', async () => {
    await expect(fetchPublicPage(site('/grande'), options)).rejects.toMatchObject({
      statusCode: 413,
    });
  });

  it('reports error statuses', async () => {
    await expect(fetchPublicPage(site('/x'), options)).rejects.toThrow(
      'A página respondeu com erro (404).',
    );
  });

  it('rejects private addresses before any request', async () => {
    await expect(fetchPublicPage('http://intranet.test/', options)).rejects.toThrow(
      'Endereço não permitido.',
    );
  });

  it('refuses to connect when DNS answers a private address (rebinding)', async () => {
    // Validation passes, but the address resolved at connection time is private.
    const rebinding = {
      validate: options.validate,
      lookup: ((host: string, opts: object, cb: never) =>
        publicOnlyLookup(host === 'site.test' ? 'localhost' : host, opts as never, cb)) as never,
    };
    await expect(fetchPublicPage(site('/artigo'), rebinding)).rejects.toThrow(
      'Endereço não permitido.',
    );
  });
});
