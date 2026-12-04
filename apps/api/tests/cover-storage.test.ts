import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/env.js', () => ({
  env: {
    LOG_LEVEL: 'silent',
    SUPABASE_URL: 'https://abc.supabase.co/',
    COVER_STORAGE_BUCKET: 'notebook-covers',
  },
}));

const { coverPublicUrl, coverStoragePath, uploadFolderOf } =
  await import('../src/services/notebooks/cover-storage.js');

describe('cover storage paths', () => {
  it('keeps every file of an upload in its own folder under the user folder', () => {
    expect(coverStoragePath('u1', 'n1', 'up1', 'original', 'png')).toBe('u1/n1/up1/original.png');
    expect(coverStoragePath('u1', 'n1', 'up1', 'thumb')).toBe('u1/n1/up1/thumb.webp');
    expect(uploadFolderOf('u1/n1/up1/display.webp')).toBe('u1/n1/up1');
  });

  it('builds the public CDN URL', () => {
    expect(coverPublicUrl('u1/n1/up1/original.png')).toBe(
      'https://abc.supabase.co/storage/v1/object/public/notebook-covers/u1/n1/up1/original.png',
    );
  });
});
