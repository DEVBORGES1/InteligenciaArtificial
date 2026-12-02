import { logger } from '../../config/logger.js';
import { processSource, type ProcessingJob } from './source-processor.js';

type Worker = (job: ProcessingJob) => Promise<void>;

/**
 * In-memory queue with limited concurrency. State lives in `sources.status`;
 * a job lost to a restart is detected by `isTracked` and marked as failed so the
 * user can reprocess it (single API instance assumed for the MVP).
 */
export class ProcessingQueue {
  private readonly waiting: ProcessingJob[] = [];
  private readonly waitingIds = new Set<string>();
  private readonly running = new Set<string>();
  private idleResolvers: (() => void)[] = [];

  constructor(
    private readonly worker: Worker = processSource,
    private readonly concurrency = 2,
  ) {}

  enqueue(job: ProcessingJob): void {
    if (this.isTracked(job.sourceId)) return;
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
