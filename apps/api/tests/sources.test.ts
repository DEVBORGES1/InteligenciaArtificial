import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/create-app.js';
import { notebooksRepository } from '../src/repositories/notebooks.repository.js';
import { sourcesRepository, type SourceDto } from '../src/repositories/sources.repository.js';
import { verifyAccessToken } from '../src/services/auth.service.js';
import { processingQueue } from '../src/services/sources/processing-queue.js';
import { sourceStorage } from '../src/services/sources/storage.js';
import { AppError } from '../src/utils/app-error.js';
import type * as StorageModule from '../src/services/sources/storage.js';

vi.mock('../src/services/auth.service.js', () => ({
  verifyAccessToken: vi.fn(async () => ({ id: 'user-1', email: 'ana@example.com' })),
}));
vi.mock('../src/config/supabase.js', () => ({ createUserClient: vi.fn(() => ({ fake: 'db' })) }));
vi.mock('../src/services/sources/storage.js', async (importOriginal) => ({
  ...(await importOriginal<typeof StorageModule>()),
  sourceStorage: { upload: vi.fn(), removeQuietly: vi.fn(), downloadIfExists: vi.fn() },
}));
vi.mock('../src/services/sources/processing-queue.js', () => ({
  processingQueue: { enqueue: vi.fn(), isTracked: vi.fn(() => false) },
}));
vi.mock('../src/repositories/notebooks.repository.js', () => ({
  notebooksRepository: { findById: vi.fn(), update: vi.fn() },
}));
vi.mock('../src/repositories/sources.repository.js', () => ({
  sourcesRepository: {
    listByNotebook: vi.fn(),
    listAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const NB = '22222222-2222-4222-8222-222222222222';
const SRC = '33333333-3333-4333-8333-333333333333';
const auth = { Authorization: 'Bearer token' };
const repo = vi.mocked(sourcesRepository);
const queue = vi.mocked(processingQueue);

const source = (overrides: Partial<SourceDto> = {}): SourceDto => ({
  id: SRC,
  notebookId: NB,
  title: 'aula.pdf',
  type: 'pdf',
  status: 'pending',
  originalUrl: null,
  mimeType: 'application/pdf',
  sizeBytes: 9,
  pageCount: null,
  chunkCount: 0,
  embeddedCount: 0,
  errorMessage: null,
  processedAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

describe('sources API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyAccessToken).mockResolvedValue({ id: 'user-1', email: 'ana@example.com' });
    vi.mocked(notebooksRepository.findById).mockResolvedValue({ id: NB } as never);
    repo.create.mockImplementation(async (_db, row) =>
      source({ id: row.id, title: row.title, type: row.type }),
    );
    queue.isTracked.mockReturnValue(false);
  });

  describe('upload', () => {
    it('stores the file under the user folder, saves the source and queues it', async () => {
      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources`)
        .set(auth)
        .attach('file', Buffer.from('%PDF-1.7 conteúdo'), {
          filename: 'Aula de Biologia.pdf',
          contentType: 'application/pdf',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe('Aula de Biologia.pdf');
      const [, path, , contentType] = vi.mocked(sourceStorage.upload).mock.calls[0]!;
      expect(path).toMatch(new RegExp(`^user-1/${NB}/[0-9a-f-]{36}/file\\.pdf$`));
      expect(contentType).toBe('application/pdf');
      expect(repo.create.mock.calls[0]![1]).toMatchObject({
        user_id: 'user-1',
        notebook_id: NB,
        type: 'pdf',
        storage_path: path,
      });
      expect(queue.enqueue).toHaveBeenCalledWith({
        sourceId: res.body.data.id,
        accessToken: 'token',
      });
    });

    it('keeps UTF-8 file names', async () => {
      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources`)
        .set(auth)
        .attach('file', Buffer.from('texto'), {
          filename: 'anotações.txt',
          contentType: 'text/plain',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe('anotações.txt');
    });

    it('rejects unsupported formats with 415 without storing anything', async () => {
      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources`)
        .set(auth)
        .attach('file', Buffer.from('GIF89a'), { filename: 'foto.gif', contentType: 'image/gif' });

      expect(res.status).toBe(415);
      expect(sourceStorage.upload).not.toHaveBeenCalled();
    });

    it('rejects a renamed file whose content does not match', async () => {
      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources`)
        .set(auth)
        .attach('file', Buffer.from('MZ executable'), {
          filename: 'virus.pdf',
          contentType: 'application/pdf',
        });

      expect(res.status).toBe(400);
      expect(sourceStorage.upload).not.toHaveBeenCalled();
    });

    it('rejects files above the size limit with 413', async () => {
      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources`)
        .set(auth)
        .attach('file', Buffer.alloc(20 * 1024 * 1024 + 1, 0x41), {
          filename: 'grande.txt',
          contentType: 'text/plain',
        });

      expect(res.status).toBe(413);
      expect(res.body.error.message).toBe('O arquivo excede o limite de 20 MB.');
    });

    it('requires a file', async () => {
      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources`)
        .set(auth)
        .field('other', 'x');

      expect(res.status).toBe(400);
    });

    it('answers 404 for a notebook of someone else', async () => {
      vi.mocked(notebooksRepository.findById).mockResolvedValue(null);

      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources`)
        .set(auth)
        .attach('file', Buffer.from('%PDF-1'), {
          filename: 'a.pdf',
          contentType: 'application/pdf',
        });

      expect(res.status).toBe(404);
      expect(sourceStorage.upload).not.toHaveBeenCalled();
    });

    it('removes the stored file when saving the source fails', async () => {
      repo.create.mockRejectedValue(new Error('db down'));

      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources`)
        .set(auth)
        .attach('file', Buffer.from('%PDF-1'), {
          filename: 'a.pdf',
          contentType: 'application/pdf',
        });

      expect(res.status).toBe(500);
      expect(sourceStorage.removeQuietly).toHaveBeenCalled();
    });

    it('rejects anonymous uploads before reading the body', async () => {
      vi.mocked(verifyAccessToken).mockRejectedValue(
        Object.assign(new Error('x'), { statusCode: 401 }),
      );
      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources`)
        .attach('file', Buffer.from('%PDF-1'), {
          filename: 'a.pdf',
          contentType: 'application/pdf',
        });

      expect(res.status).toBe(401);
    });
  });

  describe('direct upload', () => {
    const uploads = `/api/v1/notebooks/${NB}/sources/uploads`;
    const complete = (id = SRC) => `${uploads}/${id}/complete`;
    const storagePath = `user-1/${NB}/${SRC}/file.pdf`;

    it('reserves a storage path under the user folder', async () => {
      const res = await request(app)
        .post(uploads)
        .set(auth)
        .send({ fileName: 'aula.pdf', size: 1024 });

      expect(res.status).toBe(201);
      expect(res.body.data.sourceId).toMatch(/^[0-9a-f-]{36}$/);
      expect(res.body.data.path).toBe(`user-1/${NB}/${res.body.data.sourceId}/file.pdf`);
      expect(res.body.data.contentType).toBe('application/pdf');
    });

    it('tells the browser the stored type, whatever type the browser knows', async () => {
      const res = await request(app)
        .post(uploads)
        .set(auth)
        .send({ fileName: 'resumo.markdown', size: 10 });

      expect(res.status).toBe(201);
      expect(res.body.data.path).toMatch(/\/file\.md$/);
      expect(res.body.data.contentType).toBe('text/markdown');
    });

    it('ignores folders in the file name when building the path', async () => {
      const res = await request(app)
        .post(uploads)
        .set(auth)
        .send({ fileName: '../../outro/aula.pdf', size: 1024 });

      expect(res.status).toBe(201);
      expect(res.body.data.path).toBe(`user-1/${NB}/${res.body.data.sourceId}/file.pdf`);
    });

    it('rejects unsupported formats and large files before the upload', async () => {
      const exe = await request(app).post(uploads).set(auth).send({ fileName: 'x.exe', size: 10 });
      const big = await request(app)
        .post(uploads)
        .set(auth)
        .send({ fileName: 'grande.pdf', size: 21 * 1024 * 1024 });

      expect(exe.status).toBe(415);
      expect(big.status).toBe(413);
      expect(big.body.error.message).toBe('O arquivo excede o limite de 20 MB.');
    });

    it('answers 404 for a notebook of someone else', async () => {
      vi.mocked(notebooksRepository.findById).mockResolvedValue(null);
      const res = await request(app).post(uploads).set(auth).send({ fileName: 'a.pdf', size: 1 });
      expect(res.status).toBe(404);
    });

    it('registers the uploaded file and queues it', async () => {
      vi.mocked(sourceStorage.downloadIfExists).mockResolvedValue(Buffer.from('%PDF-1.7 conteúdo'));

      const res = await request(app).post(complete()).set(auth).send({ fileName: 'aula.pdf' });

      expect(res.status).toBe(201);
      expect(sourceStorage.downloadIfExists).toHaveBeenCalledWith(expect.anything(), storagePath);
      expect(repo.create.mock.calls[0]![1]).toMatchObject({
        id: SRC,
        user_id: 'user-1',
        notebook_id: NB,
        title: 'aula.pdf',
        type: 'pdf',
        storage_path: storagePath,
        mime_type: 'application/pdf',
        size_bytes: 18,
      });
      expect(queue.enqueue).toHaveBeenCalledWith({ sourceId: SRC, accessToken: 'token' });
    });

    it('answers 400 when the file never reached storage', async () => {
      vi.mocked(sourceStorage.downloadIfExists).mockResolvedValue(null);

      const res = await request(app).post(complete()).set(auth).send({ fileName: 'aula.pdf' });

      expect(res.status).toBe(400);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('deletes a stored file whose content does not match its extension', async () => {
      vi.mocked(sourceStorage.downloadIfExists).mockResolvedValue(Buffer.from('texto'));

      const res = await request(app).post(complete()).set(auth).send({ fileName: 'aula.pdf' });

      expect(res.status).toBe(400);
      expect(sourceStorage.removeQuietly).toHaveBeenCalledWith(expect.anything(), [storagePath]);
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('answers 409 when the upload was already registered, keeping the file', async () => {
      vi.mocked(sourceStorage.downloadIfExists).mockResolvedValue(Buffer.from('%PDF-1.7'));
      repo.create.mockRejectedValueOnce(new AppError(409, 'CONFLICT', 'Registro duplicado.'));

      const res = await request(app).post(complete()).set(auth).send({ fileName: 'aula.pdf' });

      expect(res.status).toBe(409);
      expect(sourceStorage.removeQuietly).not.toHaveBeenCalled();
      expect(queue.enqueue).not.toHaveBeenCalled();
    });

    it('rejects an invalid source id', async () => {
      const res = await request(app).post(complete('abc')).set(auth).send({ fileName: 'a.pdf' });
      expect(res.status).toBe(400);
    });
  });

  describe('URL', () => {
    it('blocks private addresses', async () => {
      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources/url`)
        .set(auth)
        .send({ url: 'http://127.0.0.1:8080/admin' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Endereço não permitido.');
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('rejects non-http schemes', async () => {
      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources/url`)
        .set(auth)
        .send({ url: 'file:///etc/passwd' });

      expect(res.status).toBe(400);
    });

    it.each(['https://www.youtube.com/watch?v=abc', 'https://youtu.be/abc', 'https://vimeo.com/1'])(
      'explains that video pages are not supported yet (%s)',
      async (url) => {
        const res = await request(app)
          .post(`/api/v1/notebooks/${NB}/sources/url`)
          .set(auth)
          .send({ url });

        expect(res.status).toBe(400);
        expect(res.body.error.message).toMatch(/Vídeos ainda não são suportados/);
        expect(repo.create).not.toHaveBeenCalled();
      },
    );

    it('accepts a public URL and queues it', async () => {
      const res = await request(app)
        .post(`/api/v1/notebooks/${NB}/sources/url`)
        .set(auth)
        .send({ url: 'https://93.184.216.34/artigo' });

      expect(res.status).toBe(201);
      expect(repo.create.mock.calls[0]![1]).toMatchObject({
        type: 'url',
        original_url: 'https://93.184.216.34/artigo',
        storage_path: null,
      });
      expect(queue.enqueue).toHaveBeenCalled();
    });
  });

  describe('management', () => {
    it('lists sources and marks jobs lost on restart as failed', async () => {
      const old = new Date(Date.now() - 7 * 60_000).toISOString();
      repo.listByNotebook.mockResolvedValue([
        source({ status: 'processing', updatedAt: old }),
        source({ id: 'fresh', status: 'pending' }),
      ]);
      repo.update.mockImplementation(async (_db, id, patch) =>
        source({ id, status: patch.status as SourceDto['status'] }),
      );

      const res = await request(app).get(`/api/v1/notebooks/${NB}/sources`).set(auth);

      expect(res.status).toBe(200);
      expect(res.body.data.map((s: SourceDto) => s.status)).toEqual(['failed', 'pending']);
      expect(repo.update).toHaveBeenCalledTimes(1);
    });

    it('does not mark a source processed elsewhere as interrupted before 6 minutes', async () => {
      const recent = new Date(Date.now() - 5 * 60_000).toISOString();
      repo.findById.mockResolvedValue(source({ status: 'processing', updatedAt: recent }));

      const res = await request(app).get(`/api/v1/sources/${SRC}`).set(auth);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('processing');
      expect(repo.update).not.toHaveBeenCalled();
    });

    it('renames a source', async () => {
      repo.update.mockResolvedValue(source({ title: 'Capítulo 1' }));

      const res = await request(app)
        .patch(`/api/v1/sources/${SRC}`)
        .set(auth)
        .send({ title: ' Capítulo 1 ' });

      expect(res.status).toBe(200);
      expect(repo.update).toHaveBeenCalledWith(expect.anything(), SRC, { title: 'Capítulo 1' });
    });

    it('deletes a source and its file', async () => {
      repo.remove.mockResolvedValue({ storagePath: 'user-1/nb/src/file.pdf' });

      const res = await request(app).delete(`/api/v1/sources/${SRC}`).set(auth);

      expect(res.status).toBe(204);
      expect(sourceStorage.removeQuietly).toHaveBeenCalledWith(expect.anything(), [
        'user-1/nb/src/file.pdf',
      ]);
    });

    it('reprocesses a failed source', async () => {
      repo.findById.mockResolvedValue(source({ status: 'failed' }));
      repo.update.mockResolvedValue(source({ status: 'pending' }));

      const res = await request(app).post(`/api/v1/sources/${SRC}/reprocess`).set(auth);

      expect(res.status).toBe(202);
      expect(queue.enqueue).toHaveBeenCalledWith({ sourceId: SRC, accessToken: 'token' });
    });

    it('refuses to reprocess a source that is still running', async () => {
      repo.findById.mockResolvedValue(source({ status: 'processing' }));
      queue.isTracked.mockReturnValue(true);

      const res = await request(app).post(`/api/v1/sources/${SRC}/reprocess`).set(auth);

      expect(res.status).toBe(409);
      expect(queue.enqueue).not.toHaveBeenCalled();
    });

    it('answers 404 for unknown sources', async () => {
      repo.findById.mockResolvedValue(null);
      const res = await request(app).get(`/api/v1/sources/${SRC}`).set(auth);
      expect(res.status).toBe(404);
    });
  });
});

describe('GET /sources', () => {
  it('requires authentication', async () => {
    expect((await request(createApp()).get('/api/v1/sources')).status).toBe(401);
  });

  it('lists the sources of every notebook of the signed-in user', async () => {
    repo.listAll.mockResolvedValue([source({ status: 'ready' })]);
    const response = await request(createApp()).get('/api/v1/sources').set(auth);
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(repo.listAll).toHaveBeenCalledWith({ fake: 'db' }, 'user-1');
  });
});
