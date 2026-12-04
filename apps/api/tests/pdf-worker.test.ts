import { describe, expect, it } from 'vitest';

// Own file so no other test has loaded the worker first (Vitest isolates files).
describe('pdf extractor worker', () => {
  it('loads the pdf.js worker statically so serverless bundles include it', async () => {
    // Vercel only ships files reached by static imports. pdf.js loads its worker
    // with a computed import() unless `globalThis.pdfjsWorker` is already set.
    expect((globalThis as { pdfjsWorker?: unknown }).pdfjsWorker).toBeUndefined();
    await import('../src/processors/pdf.js');
    const { pdfjsWorker } = globalThis as { pdfjsWorker?: { WorkerMessageHandler?: unknown } };
    expect(pdfjsWorker?.WorkerMessageHandler).toBeDefined();
  });
});
