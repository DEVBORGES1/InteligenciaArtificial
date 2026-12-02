import { vi } from 'vitest';
import type { NotebookDto } from '@/services/notebooks';

const json = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

/**
 * In-memory stand-in for the notebooks endpoints of the REST API.
 * Any other request fails like an unreachable network.
 */
export function createFakeNotebooksApi(initial: NotebookDto[] = []) {
  let notebooks = [...initial];
  let sequence = 0;

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), 'http://localhost');
    const method = (init.method ?? 'GET').toUpperCase();
    const match = /\/notebooks(?:\/([^/]+))?$/.exec(url.pathname);
    if (!match) throw new TypeError('Network disabled in tests');

    const id = match[1];
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : {};

    if (!id && method === 'GET') return json(200, { data: notebooks });
    if (!id && method === 'POST') {
      const now = new Date(Date.UTC(2026, 11, 2, 12, 0, sequence)).toISOString();
      const created: NotebookDto = {
        id: `nb-${++sequence}`,
        title: body.title,
        description: body.description ?? null,
        sourceCount: 0,
        sourceTypes: [],
        lastActivityAt: now,
        createdAt: now,
        updatedAt: now,
      };
      notebooks = [created, ...notebooks];
      return json(201, { data: created });
    }

    const existing = notebooks.find((notebook) => notebook.id === id);
    if (!existing) {
      return json(404, { error: { code: 'NOT_FOUND', message: 'Caderno não encontrado.' } });
    }
    if (method === 'PATCH') {
      const updated = { ...existing, ...body };
      notebooks = notebooks.map((notebook) => (notebook.id === id ? updated : notebook));
      return json(200, { data: updated });
    }
    if (method === 'DELETE') {
      notebooks = notebooks.filter((notebook) => notebook.id !== id);
      return json(204, null);
    }
    return json(405, { error: { code: 'BAD_REQUEST', message: 'Método não suportado.' } });
  });

  return {
    fetchMock,
    get notebooks() {
      return notebooks;
    },
  };
}
