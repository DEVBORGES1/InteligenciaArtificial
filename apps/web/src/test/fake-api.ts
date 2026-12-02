import { vi } from 'vitest';
import type { NotebookDto } from '@/services/notebooks';
import type { SourceDto } from '@/services/sources';

const json = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const notFound = (what: string) =>
  json(404, { error: { code: 'NOT_FOUND', message: `${what} não encontrado.` } });

const TYPES: Record<string, SourceDto['type']> = {
  pdf: 'pdf',
  docx: 'docx',
  pptx: 'pptx',
  txt: 'txt',
  md: 'md',
};

/**
 * In-memory stand-in for the notebooks and sources endpoints of the REST API.
 * New sources start as `pending` and are `ready` in the next listing, like a
 * finished background job. Any other request fails like an unreachable network.
 */
export function createFakeNotebooksApi(
  initial: NotebookDto[] = [],
  initialSources: SourceDto[] = [],
) {
  let notebooks = [...initial];
  let sources = [...initialSources];
  let sequence = 0;
  const now = () => new Date(Date.UTC(2026, 11, 2, 12, 0, ++sequence)).toISOString();

  function newSource(notebookId: string, partial: Partial<SourceDto>): SourceDto {
    const at = now();
    return {
      id: `src-${sequence}`,
      notebookId,
      title: '',
      type: 'txt',
      status: 'pending',
      originalUrl: null,
      mimeType: null,
      sizeBytes: null,
      pageCount: null,
      chunkCount: 0,
      embeddedCount: 0,
      errorMessage: null,
      processedAt: null,
      createdAt: at,
      updatedAt: at,
      ...partial,
    };
  }

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), 'http://localhost');
    const method = (init.method ?? 'GET').toUpperCase();
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : {};

    const search = /\/notebooks\/([^/]+)\/search$/.exec(url.pathname);
    if (search) {
      // Fake relevance: every indexed source "matches" unless the query mentions "bolo".
      const candidates = sources.filter(
        (source) =>
          source.notebookId === search[1] &&
          source.embeddedCount > 0 &&
          (!body.sourceIds || body.sourceIds.includes(source.id)),
      );
      const results = /bolo/i.test(body.query)
        ? []
        : candidates.map((source, index) => ({
            chunkId: `chunk-${source.id}`,
            sourceId: source.id,
            sourceTitle: source.title,
            sourceType: source.type,
            chunkIndex: 0,
            content: `Trecho de ${source.title} sobre ${body.query}`,
            pageNumber: source.type === 'pdf' ? 2 : null,
            slideNumber: source.type === 'pptx' ? 1 : null,
            similarity: 0.8 - index * 0.05,
          }));
      return json(200, { data: { query: body.query.trim(), results } });
    }

    const notebookSources = /\/notebooks\/([^/]+)\/sources(\/url)?$/.exec(url.pathname);
    if (notebookSources) {
      const [, notebookId, isUrl] = notebookSources;
      if (!notebooks.some((nb) => nb.id === notebookId)) return notFound('Caderno');
      if (method === 'GET') {
        // Jobs queued before this listing have "finished".
        sources = sources.map((source) =>
          source.notebookId === notebookId && source.status === 'pending'
            ? { ...source, status: 'ready', chunkCount: 3, embeddedCount: 3 }
            : source,
        );
        return json(200, { data: sources.filter((source) => source.notebookId === notebookId) });
      }
      if (isUrl) {
        const created = newSource(notebookId!, {
          type: 'url',
          title: body.url,
          originalUrl: body.url,
        });
        sources = [created, ...sources];
        return json(201, { data: created });
      }
      const file = (init.body as FormData).get('file') as File;
      const extension = file.name.split('.').pop()!.toLowerCase();
      const created = newSource(notebookId!, {
        title: file.name,
        type: TYPES[extension] ?? 'txt',
        sizeBytes: file.size,
      });
      sources = [created, ...sources];
      notebooks = notebooks.map((nb) =>
        nb.id === notebookId ? { ...nb, sourceCount: nb.sourceCount + 1 } : nb,
      );
      return json(201, { data: created });
    }

    const sourceMatch = /\/sources\/([^/]+)(\/reprocess)?$/.exec(url.pathname);
    if (sourceMatch) {
      const [, id, reprocess] = sourceMatch;
      const existing = sources.find((source) => source.id === id);
      if (!existing) return notFound('Fonte');
      if (reprocess) {
        const updated = { ...existing, status: 'pending' as const, errorMessage: null };
        sources = sources.map((source) => (source.id === id ? updated : source));
        return json(202, { data: updated });
      }
      if (method === 'PATCH') {
        const updated = { ...existing, title: body.title };
        sources = sources.map((source) => (source.id === id ? updated : source));
        return json(200, { data: updated });
      }
      if (method === 'DELETE') {
        sources = sources.filter((source) => source.id !== id);
        return json(204, null);
      }
    }

    const match = /\/notebooks(?:\/([^/]+))?$/.exec(url.pathname);
    if (!match) throw new TypeError('Network disabled in tests');

    const id = match[1];
    if (!id && method === 'GET') return json(200, { data: notebooks });
    if (!id && method === 'POST') {
      const at = now();
      const created: NotebookDto = {
        id: `nb-${sequence}`,
        title: body.title,
        description: body.description ?? null,
        sourceCount: 0,
        sourceTypes: [],
        lastActivityAt: at,
        createdAt: at,
        updatedAt: at,
      };
      notebooks = [created, ...notebooks];
      return json(201, { data: created });
    }

    const existing = notebooks.find((notebook) => notebook.id === id);
    if (!existing) return notFound('Caderno');
    if (method === 'PATCH') {
      const updated = { ...existing, ...body };
      notebooks = notebooks.map((notebook) => (notebook.id === id ? updated : notebook));
      return json(200, { data: updated });
    }
    if (method === 'DELETE') {
      notebooks = notebooks.filter((notebook) => notebook.id !== id);
      sources = sources.filter((source) => source.notebookId !== id);
      return json(204, null);
    }
    return json(405, { error: { code: 'BAD_REQUEST', message: 'Método não suportado.' } });
  });

  return {
    fetchMock,
    get notebooks() {
      return notebooks;
    },
    get sources() {
      return sources;
    },
  };
}
