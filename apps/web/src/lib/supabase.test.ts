import { beforeEach, describe, expect, it, vi } from 'vitest';

const upload = vi.fn();

vi.unmock('@/lib/supabase');
vi.mock('./env', () => ({
  publicEnv: { apiUrl: '/api/v1', supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'anon' },
}));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ storage: { from: () => ({ upload }) } }),
}));

describe('uploadSourceFile', () => {
  beforeEach(() => upload.mockReset().mockResolvedValue({ data: {}, error: null }));

  it('uploads the file with the type the API expects, not the browser guess', async () => {
    const { uploadSourceFile } = await import('./supabase');
    // Windows browsers often give .md files an empty type.
    const md = new File(['# Resumo'], 'resumo.md', { type: '' });

    await uploadSourceFile('user-1/nb/src/file.md', md, 'text/markdown');

    const [path, body] = upload.mock.calls[0]!;
    expect(path).toBe('user-1/nb/src/file.md');
    expect(body).toBeInstanceOf(Blob);
    expect((body as Blob).type).toBe('text/markdown');
    expect(await (body as Blob).text()).toBe('# Resumo');
  });

  it('throws when Storage refuses the file', async () => {
    const { uploadSourceFile } = await import('./supabase');
    upload.mockResolvedValue({ data: null, error: new Error('415') });

    await expect(
      uploadSourceFile('p', new File(['x'], 'a.pdf'), 'application/pdf'),
    ).rejects.toThrow();
  });
});
