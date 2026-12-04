import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/create-app.js';
import { notebooksRepository, type NotebookDto } from '../src/repositories/notebooks.repository.js';
import { verifyAccessToken } from '../src/services/auth.service.js';
import { coverService } from '../src/services/notebooks/cover.service.js';
import { sourceStorage } from '../src/services/sources/storage.js';
import { AppError } from '../src/utils/app-error.js';

vi.mock('../src/services/auth.service.js', () => ({ verifyAccessToken: vi.fn() }));
vi.mock('../src/config/supabase.js', () => ({ createUserClient: vi.fn(() => ({ fake: 'db' })) }));
vi.mock('../src/repositories/sources.repository.js', () => ({
  sourcesRepository: { storagePathsOfNotebook: vi.fn(async () => ['u/n/s/file.pdf']) },
}));
vi.mock('../src/services/sources/storage.js', () => ({
  sourceStorage: { removeQuietly: vi.fn(async () => undefined) },
}));
vi.mock('../src/services/notebooks/cover.service.js', () => ({
  coverService: { removeAllFiles: vi.fn(async () => undefined) },
}));
vi.mock('../src/repositories/notebooks.repository.js', () => ({
  notebooksRepository: {
    list: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const USER = { id: '11111111-1111-4111-8111-111111111111', email: 'ana@example.com' };
const ID = '22222222-2222-4222-8222-222222222222';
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
const auth = { Authorization: 'Bearer valid-token' };

describe('notebooks API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyAccessToken).mockImplementation(async (token) => {
      if (token === 'valid-token') return USER;
      throw AppError.unauthorized();
    });
  });

  it('rejects an invalid token', async () => {
    const res = await request(app).get('/api/v1/notebooks').set('Authorization', 'Bearer bad');

    expect(res.status).toBe(401);
    expect(repo.list).not.toHaveBeenCalled();
  });

  it('lists the notebooks of the user', async () => {
    repo.list.mockResolvedValue([NOTEBOOK]);

    const res = await request(app).get('/api/v1/notebooks').set(auth);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: [NOTEBOOK] });
  });

  it('creates a notebook for the authenticated user with trimmed fields', async () => {
    repo.create.mockResolvedValue(NOTEBOOK);

    const res = await request(app)
      .post('/api/v1/notebooks')
      .set(auth)
      .send({ title: '  Biologia  ', description: '   ' });

    expect(res.status).toBe(201);
    expect(repo.create).toHaveBeenCalledWith(expect.anything(), USER.id, {
      title: 'Biologia',
      description: null,
    });
  });

  it('rejects unknown fields such as user_id', async () => {
    const res = await request(app)
      .post('/api/v1/notebooks')
      .set(auth)
      .send({ title: 'X', user_id: 'someone-else' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('validates the title', async () => {
    const res = await request(app).post('/api/v1/notebooks').set(auth).send({ title: '' });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0]).toEqual({ path: 'title', message: 'Informe um título.' });
  });

  it('rejects a title longer than 200 characters', async () => {
    const res = await request(app)
      .post('/api/v1/notebooks')
      .set(auth)
      .send({ title: 'a'.repeat(201) });

    expect(res.status).toBe(400);
  });

  it('returns 404 for a notebook that does not exist or belongs to someone else', async () => {
    repo.findById.mockResolvedValue(null);

    const res = await request(app).get(`/api/v1/notebooks/${ID}`).set(auth);

    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Caderno não encontrado.');
  });

  it('rejects malformed ids before touching the database', async () => {
    const res = await request(app).get('/api/v1/notebooks/not-a-uuid').set(auth);

    expect(res.status).toBe(400);
    expect(repo.findById).not.toHaveBeenCalled();
  });

  it('updates a notebook', async () => {
    repo.update.mockResolvedValue({ ...NOTEBOOK, title: 'Química' });

    const res = await request(app)
      .patch(`/api/v1/notebooks/${ID}`)
      .set(auth)
      .send({ title: 'Química' });

    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Química');
    expect(repo.update).toHaveBeenCalledWith(expect.anything(), ID, { title: 'Química' });
  });

  it('requires at least one field to update', async () => {
    const res = await request(app).patch(`/api/v1/notebooks/${ID}`).set(auth).send({});

    expect(res.status).toBe(400);
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('deletes a notebook and its stored files', async () => {
    repo.remove.mockResolvedValue(true);

    const res = await request(app).delete(`/api/v1/notebooks/${ID}`).set(auth);

    expect(res.status).toBe(204);
    expect(vi.mocked(sourceStorage.removeQuietly)).toHaveBeenCalledWith(expect.anything(), [
      'u/n/s/file.pdf',
    ]);
    expect(vi.mocked(coverService.removeAllFiles)).toHaveBeenCalledWith(
      { db: expect.anything(), userId: USER.id },
      ID,
    );
  });

  it('returns 404 when deleting a missing notebook', async () => {
    repo.remove.mockResolvedValue(false);

    const res = await request(app).delete(`/api/v1/notebooks/${ID}`).set(auth);

    expect(res.status).toBe(404);
    expect(vi.mocked(coverService.removeAllFiles)).not.toHaveBeenCalled();
  });
});
