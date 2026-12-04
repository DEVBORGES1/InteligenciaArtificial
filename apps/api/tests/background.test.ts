import { waitUntil } from '@vercel/functions';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepAlive } from '../src/utils/background.js';

vi.mock('@vercel/functions', () => ({ waitUntil: vi.fn() }));

describe('keepAlive', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.mocked(waitUntil).mockClear();
  });

  it('does nothing outside Vercel', () => {
    vi.stubEnv('VERCEL', '');
    keepAlive(Promise.resolve());
    expect(waitUntil).not.toHaveBeenCalled();
  });

  it('hands the promise to waitUntil on Vercel', () => {
    vi.stubEnv('VERCEL', '1');
    const work = Promise.resolve();
    keepAlive(work);
    expect(waitUntil).toHaveBeenCalledWith(work);
  });
});
