import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/create-app.js';
import {
  notebooksRepository,
  type CoverColumns,
  type NotebookDto,
} from '../src/repositories/notebooks.repository.js';
import { verifyAccessToken } from '../src/services/auth.service.js';
import { coverStorage } from '../src/services/notebooks/cover-storage.js';
import { fetchPublicImage } from '../src/services/sources/url-fetcher.js';
import { AppError } from '../src/utils/app-error.js';
import { assertPublicHttpUrl } from '../src/utils/url-guard.js';
import { jpeg, png, webp } from './helpers/images.js';

vi.mock('../src/services/auth.service.js', () => ({ verifyAccessToken: vi.fn() }));
vi.mock('../src/config/supabase.js', () => ({ createUserClient: vi.fn(() => ({ fake: 'db' })) }));
vi.mock('../src/repositories/notebooks.repository.js', () => ({
  notebooksRepository: { findCover: vi.fn(), updateCover: vi.fn() },
}));
vi.mock('../src/services/notebooks/cover-storage.js', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  coverStorage: {
    downloadIfExists: vi.fn(),
    listNames: vi.fn(async () => []),
    removeQuietly: vi.fn(async () => undefined),
  },
}));
vi.mock('../src/services/sources/url-fetcher.js', () => ({ fetchPublicImage: vi.fn() }));
vi.mock('../src/utils/url-guard.js', () => ({ assertPublicHttpUrl: vi.fn() }));

const USER = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@example.com' };
const ID = '22222222-2222-4222-8222-222222222222';
const UPLOAD = '33333333-3333-4333-8333-333333333333';
const OLD_UPLOAD = '44444444-4444-4444-8444-444444444444';
const FOLDER = `${USER.id}/${ID}`;

const EMPTY: CoverColumns = {
  cover_preset: null,
  cover_path: null,
  cover_thumb_path: null,
  cover_display_path: null,
  cover_position_x: 50,
  cover_position_y: 50,
};

const NOTEBOOK: NotebookDto = {
  id: ID,
  title: 'Biologia',
  description: null,
  sourceCount: 0,
  sourceTypes: [],
  cover: null,
  lastActivityAt: '2026-12-02T12:00:00.000Z',
  createdAt: '2026-12-02T12:00:00.000Z',
  updatedAt: '2026-12-02T12:00:00.000Z',
};

const repo = vi.mocked(notebooksRepository);
const storage = vi.mocked(coverStorage);
const auth = { Authorization: 'Bearer valid-token' };
const base = `/api/v1/notebooks/${ID}/cover`;

/** Files present in the fake bucket for the upload being completed. */
function stored(files: Record<string, Buffer>) {
  storage.downloadIfExists.mockImplementation(
    async (_db, path) => files[path.split('/').pop()!] ?? null,
  );
}

describe('notebook covers API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyAccessToken).mockImplementation(async (token) => {
      if (token === 'valid-token') return USER;
      throw AppError.unauthorized();
    });
    repo.findCover.mockResolvedValue(EMPTY);
    repo.updateCover.mockResolvedValue(NOTEBOOK);
    storage.listNames.mockResolvedValue([]);
  });

  it('requires authentication', async () => {
    const res = await request(app).put(base).send({ preset: 'brasa' });

    expect(res.status).toBe(401);
    expect(repo.updateCover).not.toHaveBeenCalled();
  });

  describe('upload', () => {
    it('reserves paths inside the user folder for the original and the reduced versions', async () => {
      const res = await request(app)
        .post(`${base}/uploads`)
        .set(auth)
        .send({ contentType: 'image/png', size: 300_000 });

      expect(res.status).toBe(201);
      const { uploadId, original, thumb, display, bucket } = res.body.data;
      expect(bucket).toBe('notebook-covers');
      expect(original).toEqual({
        path: `${FOLDER}/${uploadId}/original.png`,
        contentType: 'image/png',
      });
      expect(thumb.path).toBe(`${FOLDER}/${uploadId}/thumb.webp`);
      expect(display.path).toBe(`${FOLDER}/${uploadId}/display.webp`);
    });

    it('refuses unsupported types and files above the limit', async () => {
      const svg = await request(app)
        .post(`${base}/uploads`)
        .set(auth)
        .send({ contentType: 'image/svg+xml', size: 1000 });
      const big = await request(app)
        .post(`${base}/uploads`)
        .set(auth)
        .send({ contentType: 'image/jpeg', size: 6 * 1024 * 1024 });

      expect(svg.status).toBe(415);
      expect(big.status).toBe(413);
      expect(big.body.error.message).toBe('A imagem excede o limite de 5 MB.');
    });

    it('returns 404 for a notebook of another user', async () => {
      repo.findCover.mockResolvedValue(null);

      const res = await request(app)
        .post(`${base}/uploads`)
        .set(auth)
        .send({ contentType: 'image/png', size: 1000 });

      expect(res.status).toBe(404);
    });

    it('completes: checks the content, saves the cover and removes the previous files', async () => {
      stored({
        'original.jpg': jpeg(1600, 900),
        'thumb.webp': webp(720, 405),
        'display.webp': webp(1600, 900),
      });
      storage.listNames.mockResolvedValue([OLD_UPLOAD, UPLOAD]);

      const res = await request(app)
        .post(`${base}/uploads/${UPLOAD}/complete`)
        .set(auth)
        .send({ extension: 'jpg', positionX: 30.25, positionY: 70 });

      expect(res.status).toBe(200);
      expect(repo.updateCover).toHaveBeenCalledWith(expect.anything(), ID, {
        cover_preset: null,
        cover_path: `${FOLDER}/${UPLOAD}/original.jpg`,
        cover_thumb_path: `${FOLDER}/${UPLOAD}/thumb.webp`,
        cover_display_path: `${FOLDER}/${UPLOAD}/display.webp`,
        cover_position_x: 30.3,
        cover_position_y: 70,
      });
      const removed = storage.removeQuietly.mock.calls.flatMap(([, paths]) => paths);
      expect(removed).toContain(`${FOLDER}/${OLD_UPLOAD}/original.jpg`);
      expect(removed).toContain(`${FOLDER}/${OLD_UPLOAD}/thumb.webp`);
      expect(removed.some((path) => path.includes(UPLOAD))).toBe(false);
    });

    it('works without reduced versions (the original is used everywhere)', async () => {
      stored({ 'original.png': png(1200, 500) });

      const res = await request(app)
        .post(`${base}/uploads/${UPLOAD}/complete`)
        .set(auth)
        .send({ extension: 'png' });

      expect(res.status).toBe(200);
      expect(repo.updateCover).toHaveBeenCalledWith(
        expect.anything(),
        ID,
        expect.objectContaining({
          cover_thumb_path: null,
          cover_display_path: null,
          cover_position_x: 50,
          cover_position_y: 50,
        }),
      );
    });

    it('discards a reduced version that is not a real WEBP', async () => {
      stored({ 'original.png': png(1200, 500), 'thumb.webp': Buffer.from('<script>') });

      await request(app)
        .post(`${base}/uploads/${UPLOAD}/complete`)
        .set(auth)
        .send({ extension: 'png' });

      expect(repo.updateCover).toHaveBeenCalledWith(
        expect.anything(),
        ID,
        expect.objectContaining({ cover_thumb_path: null }),
      );
      expect(storage.removeQuietly).toHaveBeenCalledWith(expect.anything(), [
        `${FOLDER}/${UPLOAD}/thumb.webp`,
      ]);
    });

    it('rejects a file whose content is not an image and deletes the upload', async () => {
      stored({ 'original.png': Buffer.from('MZ fake executable renamed to png') });

      const res = await request(app)
        .post(`${base}/uploads/${UPLOAD}/complete`)
        .set(auth)
        .send({ extension: 'png' });

      expect(res.status).toBe(400);
      expect(repo.updateCover).not.toHaveBeenCalled();
      expect(storage.removeQuietly).toHaveBeenCalledWith(expect.anything(), [
        `${FOLDER}/${UPLOAD}/original.png`,
        `${FOLDER}/${UPLOAD}/thumb.webp`,
        `${FOLDER}/${UPLOAD}/display.webp`,
      ]);
    });

    it('rejects a real image whose format differs from the declared one', async () => {
      stored({ 'original.png': jpeg(1600, 900) });

      const res = await request(app)
        .post(`${base}/uploads/${UPLOAD}/complete`)
        .set(auth)
        .send({ extension: 'png' });

      expect(res.status).toBe(400);
      expect(repo.updateCover).not.toHaveBeenCalled();
    });

    it('rejects an image that is too small for a cover', async () => {
      stored({ 'original.png': png(100, 40) });

      const res = await request(app)
        .post(`${base}/uploads/${UPLOAD}/complete`)
        .set(auth)
        .send({ extension: 'png' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/pequena demais/);
    });

    it('fails clearly when the file never reached the storage', async () => {
      stored({});

      const res = await request(app)
        .post(`${base}/uploads/${UPLOAD}/complete`)
        .set(auth)
        .send({ extension: 'jpg' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('A imagem não foi enviada. Tente novamente.');
    });

    it('deletes the new files when saving in the database fails', async () => {
      stored({ 'original.jpg': jpeg(1600, 900) });
      repo.updateCover.mockRejectedValue(
        new AppError(503, 'SERVICE_UNAVAILABLE', 'Banco de dados indisponível no momento.'),
      );

      const res = await request(app)
        .post(`${base}/uploads/${UPLOAD}/complete`)
        .set(auth)
        .send({ extension: 'jpg' });

      expect(res.status).toBe(503);
      expect(storage.removeQuietly).toHaveBeenCalledWith(
        expect.anything(),
        expect.arrayContaining([`${FOLDER}/${UPLOAD}/original.jpg`]),
      );
      expect(storage.listNames).not.toHaveBeenCalled();
    });

    it('never accepts a path from the client (ids are validated)', async () => {
      const res = await request(app)
        .post(`${base}/uploads/..%2F..%2Fother-user/complete`)
        .set(auth)
        .send({ extension: 'jpg' });

      expect(res.status).toBe(400);
      expect(storage.downloadIfExists).not.toHaveBeenCalled();
    });
  });

  describe('preset, position and removal', () => {
    it('sets a preset cover and removes uploaded files', async () => {
      storage.listNames.mockResolvedValue([OLD_UPLOAD]);

      const res = await request(app).put(base).set(auth).send({ preset: 'aurora', positionY: 20 });

      expect(res.status).toBe(200);
      expect(repo.updateCover).toHaveBeenCalledWith(expect.anything(), ID, {
        cover_preset: 'aurora',
        cover_path: null,
        cover_thumb_path: null,
        cover_display_path: null,
        cover_position_x: 50,
        cover_position_y: 20,
      });
      const removed = storage.removeQuietly.mock.calls.flatMap(([, paths]) => paths);
      expect(removed).toContain(`${FOLDER}/${OLD_UPLOAD}/original.webp`);
    });

    it('refuses an unknown preset', async () => {
      const res = await request(app).put(base).set(auth).send({ preset: '../../etc' });

      expect(res.status).toBe(400);
      expect(repo.updateCover).not.toHaveBeenCalled();
    });

    it('changes only the framing', async () => {
      repo.findCover.mockResolvedValue({ ...EMPTY, cover_preset: 'brasa' });

      const res = await request(app).patch(base).set(auth).send({ positionX: 10, positionY: 90 });

      expect(res.status).toBe(200);
      expect(repo.updateCover).toHaveBeenCalledWith(expect.anything(), ID, {
        cover_position_x: 10,
        cover_position_y: 90,
      });
    });

    it('validates the position range', async () => {
      const res = await request(app).patch(base).set(auth).send({ positionX: 120, positionY: -5 });

      expect(res.status).toBe(400);
    });

    it('answers 409 when repositioning a notebook without cover', async () => {
      const res = await request(app).patch(base).set(auth).send({ positionX: 10, positionY: 90 });

      expect(res.status).toBe(409);
    });

    it('removes the cover and its files', async () => {
      repo.findCover.mockResolvedValue({
        ...EMPTY,
        cover_path: `${FOLDER}/${OLD_UPLOAD}/original.png`,
      });
      storage.listNames.mockResolvedValue([OLD_UPLOAD]);

      const res = await request(app).delete(base).set(auth);

      expect(res.status).toBe(200);
      expect(repo.updateCover).toHaveBeenCalledWith(
        expect.anything(),
        ID,
        expect.objectContaining({ cover_path: null, cover_preset: null }),
      );
      const removed = storage.removeQuietly.mock.calls.flatMap(([, paths]) => paths);
      expect(removed).toContain(`${FOLDER}/${OLD_UPLOAD}/original.png`);
    });

    it('keeps the files when the database update fails', async () => {
      repo.updateCover.mockRejectedValue(new AppError(500, 'INTERNAL_ERROR', 'Erro interno.'));
      storage.listNames.mockResolvedValue([OLD_UPLOAD]);

      const res = await request(app).delete(base).set(auth);

      expect(res.status).toBe(500);
      expect(storage.removeQuietly).not.toHaveBeenCalled();
    });
  });

  describe('import from URL', () => {
    it('returns the image bytes for the browser to continue the upload', async () => {
      vi.mocked(fetchPublicImage).mockResolvedValue({
        url: 'https://images.example.com/a.png',
        contentType: 'image/png',
        body: png(1200, 600),
      });

      const res = await request(app)
        .post('/api/v1/covers/import')
        .set(auth)
        .send({ url: 'https://images.example.com/a.png' })
        .buffer(true)
        .parse((response, done) => {
          const chunks: Buffer[] = [];
          response.on('data', (chunk: Buffer) => chunks.push(chunk));
          response.on('end', () => done(null, Buffer.concat(chunks)));
        });

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toBe('image/png');
      expect(res.headers['cache-control']).toBe('no-store');
      expect(Buffer.compare(res.body as Buffer, png(1200, 600))).toBe(0);
      expect(assertPublicHttpUrl).toHaveBeenCalled();
    });

    it('refuses content that is not an image even if the server says it is', async () => {
      vi.mocked(fetchPublicImage).mockResolvedValue({
        url: 'https://evil.example.com/x.png',
        contentType: 'image/png',
        body: Buffer.from('<html>not an image</html>'),
      });

      const res = await request(app)
        .post('/api/v1/covers/import')
        .set(auth)
        .send({ url: 'https://evil.example.com/x.png' });

      expect(res.status).toBe(400);
    });

    it('propagates the SSRF guard refusal', async () => {
      vi.mocked(assertPublicHttpUrl).mockRejectedValue(
        AppError.badRequest('Endereço não permitido.'),
      );

      const res = await request(app)
        .post('/api/v1/covers/import')
        .set(auth)
        .send({ url: 'http://169.254.169.254/latest/meta-data' });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Endereço não permitido.');
      expect(fetchPublicImage).not.toHaveBeenCalled();
    });
  });
});
