import { waitUntil } from '@vercel/functions';

/**
 * Keeps a Vercel Function alive until `work` settles, so background jobs
 * (source processing) are not suspended once the response is sent. Outside
 * Vercel (local dev, tests) the Node process stays up and nothing is needed.
 */
export function keepAlive(work: Promise<unknown>): void {
  if (process.env.VERCEL) waitUntil(work);
}
