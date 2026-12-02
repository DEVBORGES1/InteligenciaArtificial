import { describe, expect, it, vi } from 'vitest';
import { ProcessingQueue } from '../src/services/sources/processing-queue.js';

const job = (sourceId: string) => ({ sourceId, accessToken: 't' });

describe('ProcessingQueue', () => {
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
