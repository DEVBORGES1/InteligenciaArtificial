import { describe, expect, it, vi } from 'vitest';
import { ProcessingQueue } from '../src/services/sources/processing-queue.js';
import { keepAlive } from '../src/utils/background.js';

vi.mock('../src/utils/background.js', () => ({ keepAlive: vi.fn() }));

const job = (sourceId: string) => ({ sourceId, accessToken: 't' });

describe('ProcessingQueue', () => {
  it('keeps the function alive while a job runs', async () => {
    vi.mocked(keepAlive).mockClear();
    const queue = new ProcessingQueue(async () => undefined, 1);

    queue.enqueue(job('a'));
    await queue.onIdle();

    expect(keepAlive).toHaveBeenCalledTimes(1);
    expect(vi.mocked(keepAlive).mock.calls[0]![0]).toBeInstanceOf(Promise);
  });

  it('keeps each queued job alive from the request that queued it', async () => {
    vi.mocked(keepAlive).mockClear();
    let release!: () => void;
    const worker = vi.fn(() => new Promise<void>((resolve) => (release = resolve)));
    const queue = new ProcessingQueue(worker, 1);

    ['a', 'b', 'c'].forEach((id) => queue.enqueue(job(id)));

    // Registered at enqueue time, while 'b' and 'c' still wait for 'a'.
    expect(keepAlive).toHaveBeenCalledTimes(3);
    const [, , waitingForC] = vi.mocked(keepAlive).mock.calls.map(([promise]) => promise);
    let settled = false;
    void waitingForC!.then(() => (settled = true));

    for (let i = 0; i < 3; i++) {
      release();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    await queue.onIdle();
    await Promise.resolve();
    expect(settled).toBe(true);
  });

  it('runs jobs with limited concurrency', async () => {
    let running = 0;
    let peak = 0;
    const worker = vi.fn(async () => {
      running++;
      peak = Math.max(peak, running);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running--;
    });
    const queue = new ProcessingQueue(worker, 2);

    ['a', 'b', 'c', 'd', 'e'].forEach((id) => queue.enqueue(job(id)));
    await queue.onIdle();

    expect(worker).toHaveBeenCalledTimes(5);
    expect(peak).toBe(2);
  });

  it('ignores a source that is already queued or running and tracks it', async () => {
    let release!: () => void;
    const worker = vi.fn(() => new Promise<void>((resolve) => (release = resolve)));
    const queue = new ProcessingQueue(worker, 1);

    queue.enqueue(job('a'));
    queue.enqueue(job('a'));
    expect(queue.isTracked('a')).toBe(true);

    release();
    await queue.onIdle();
    expect(worker).toHaveBeenCalledTimes(1);
    expect(queue.isTracked('a')).toBe(false);
  });

  it('keeps going after a crashing job', async () => {
    const worker = vi.fn(async (j: { sourceId: string }) => {
      if (j.sourceId === 'bad') throw new Error('boom');
    });
    const queue = new ProcessingQueue(worker, 1);

    queue.enqueue(job('bad'));
    queue.enqueue(job('ok'));
    await queue.onIdle();

    expect(worker).toHaveBeenCalledTimes(2);
  });
});
