import { logger } from '../../config/logger.js';
import { keepAlive } from '../../utils/background.js';
import { processSource, type ProcessingJob } from './source-processor.js';

type Worker = (job: ProcessingJob) => Promise<void>;

/**
 * In-memory queue with limited concurrency, per instance. State lives in
 * `sources.status`; on Vercel each job keeps its function alive (`keepAlive`).
 * A job lost to a restart is marked as failed after a grace period so the user
 * can reprocess it.
 */
export class ProcessingQueue {
  private readonly waiting: ProcessingJob[] = [];
  private readonly waitingIds = new Set<string>();
  private readonly running = new Set<string>();
  private readonly finished = new Map<string, () => void>();
  private idleResolvers: (() => void)[] = [];

  constructor(
    private readonly worker: Worker = processSource,
    private readonly concurrency = 2,
  ) {}

  enqueue(job: ProcessingJob): void {
    if (this.isTracked(job.sourceId)) return;
    // Kept alive from the request that queued it (its own function budget),
    // not from whichever earlier job happens to start it in `drain`.
    keepAlive(new Promise<void>((resolve) => this.finished.set(job.sourceId, resolve)));
    this.waiting.push(job);
    this.waitingIds.add(job.sourceId);
    this.drain();
  }

  isTracked(sourceId: string): boolean {
    return this.waitingIds.has(sourceId) || this.running.has(sourceId);
  }

  /** Resolves when nothing is waiting or running (used by tests). */
  onIdle(): Promise<void> {
    if (this.waiting.length === 0 && this.running.size === 0) return Promise.resolve();
    return new Promise((resolve) => this.idleResolvers.push(resolve));
  }

  private drain(): void {
    while (this.running.size < this.concurrency && this.waiting.length > 0) {
      const job = this.waiting.shift()!;
      this.waitingIds.delete(job.sourceId);
      this.running.add(job.sourceId);
      this.worker(job)
        .catch((error: unknown) => logger.error({ err: error }, 'Processing job crashed'))
        .finally(() => {
          this.running.delete(job.sourceId);
          this.finished.get(job.sourceId)?.();
          this.finished.delete(job.sourceId);
          this.drain();
          if (this.waiting.length === 0 && this.running.size === 0) {
            this.idleResolvers.forEach((resolve) => resolve());
            this.idleResolvers = [];
          }
        });
    }
  }
}

export const processingQueue = new ProcessingQueue();
