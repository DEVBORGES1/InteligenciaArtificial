import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { createFakeNotebooksApi } from './fake-api';

// Tests never talk to a real Supabase project: auth is injected by renderApp().
vi.mock('@/lib/supabase', () => ({
  supabase: null,
  getAccessToken: async () => 'test-token',
  // Direct upload to Storage: the fake API checks only the API calls around it.
  uploadSourceFile: vi.fn(async () => undefined),
  uploadCoverFile: vi.fn(async () => undefined),
}));

// jsdom does not implement the modal API of <dialog>.
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

beforeEach(() => {
  window.localStorage.clear();
  // Default: an empty notebooks API; every other endpoint is unreachable.
  vi.stubGlobal('fetch', createFakeNotebooksApi().fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
