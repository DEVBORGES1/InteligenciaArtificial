// Vercel only accepts an Express entrypoint that imports `express` itself.
import 'express';
import { createApp } from './create-app.js';

/** Vercel entrypoint: the Express app as the default export (no `listen`). */
export default createApp();
