import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/services/api';
import { isInProgress, sourcesApi, type SourceDto } from '@/services/sources';
import type { LoadStatus } from '@/contexts/notebooks-context';
import { useNotebooks } from './use-notebooks';

const POLL_MS = 2500;

const message = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback;

/**
 * Sources of one notebook. While any source is pending or processing, the list
 * is refreshed every few seconds until processing ends. A change of `revision`
 * (e.g. the notebook's source count, after a source is added elsewhere) refetches
 * the list in the background.
 */
export function useSources(notebookId: string, revision = '') {
  const { refresh: refreshNotebooks } = useNotebooks();
  const [sources, setSources] = useState<SourceDto[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    sourcesApi
      .list(notebookId)
      .then((data) => {
        if (!active) return;
        setSources(data);
        setErrorMessage(null);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(message(error, 'Não foi possível carregar as fontes.'));
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [notebookId, reloadKey, revision]);

  const hasActive = sources.some(isInProgress);
  useEffect(() => {
    if (!hasActive) return;
    const timer = window.setInterval(() => {
      sourcesApi
        .list(notebookId)
        .then((data) => {
          setSources(data);
          // Processing finished: the notebook card counts and types may change.
          if (!data.some(isInProgress)) refreshNotebooks();
        })
        .catch(() => {
          // Transient failure while polling: keep the last known list.
        });
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [hasActive, notebookId, refreshNotebooks]);

  const reload = useCallback(() => {
    setStatus('loading');
    setReloadKey((key) => key + 1);
  }, []);

  const replace = (updated: SourceDto) =>
    setSources((current) => current.map((item) => (item.id === updated.id ? updated : item)));

  const upload = useCallback(
    async (file: File) => {
      const created = await sourcesApi.upload(notebookId, file);
      setSources((current) => [created, ...current]);
      refreshNotebooks();
      return created;
    },
    [notebookId, refreshNotebooks],
  );

  const addUrl = useCallback(
    async (url: string) => {
      const created = await sourcesApi.addUrl(notebookId, url);
      setSources((current) => [created, ...current]);
      refreshNotebooks();
      return created;
    },
    [notebookId, refreshNotebooks],
  );

  const rename = useCallback(async (id: string, title: string) => {
    replace(await sourcesApi.rename(id, title));
  }, []);

  const remove = useCallback(
    async (id: string) => {
      await sourcesApi.remove(id);
      setSources((current) => current.filter((item) => item.id !== id));
      refreshNotebooks();
    },
    [refreshNotebooks],
  );

  const reprocess = useCallback(async (id: string) => {
    replace(await sourcesApi.reprocess(id));
  }, []);

  return { sources, status, errorMessage, reload, upload, addUrl, rename, remove, reprocess };
}

export type SourcesState = ReturnType<typeof useSources>;
