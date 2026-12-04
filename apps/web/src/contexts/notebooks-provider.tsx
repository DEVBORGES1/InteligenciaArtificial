import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError } from '@/services/api';
import { notebooksApi, type NotebookDto } from '@/services/notebooks';
import { NotebooksContext, type LoadStatus, type NotebooksState } from './notebooks-context';

const byRecentUpdate = (a: NotebookDto, b: NotebookDto) => b.updatedAt.localeCompare(a.updatedAt);

/** Cadernos do usuário autenticado, carregados da API. */
export function NotebooksProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [notebooks, setNotebooks] = useState<NotebookDto[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    notebooksApi
      .list()
      .then((data) => {
        if (!active) return;
        setNotebooks(data);
        setErrorMessage(null);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Não foi possível carregar os cadernos.',
        );
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reload = useCallback(() => {
    setStatus('loading');
    setReloadKey((key) => key + 1);
  }, []);

  const refresh = useCallback(() => {
    notebooksApi
      .list()
      .then(setNotebooks)
      .catch(() => {
        // Background refresh: the current list stays on screen.
      });
  }, []);

  const create = useCallback<NotebooksState['create']>(async (input) => {
    const created = await notebooksApi.create(input);
    setNotebooks((current) => [created, ...current]);
    return created;
  }, []);

  const update = useCallback<NotebooksState['update']>(async (id, input) => {
    const updated = await notebooksApi.update(id, input);
    setNotebooks((current) =>
      current.map((item) => (item.id === id ? updated : item)).toSorted(byRecentUpdate),
    );
    return updated;
  }, []);

  const remove = useCallback<NotebooksState['remove']>(async (id) => {
    await notebooksApi.remove(id);
    setNotebooks((current) => current.filter((item) => item.id !== id));
  }, []);

  const value = useMemo(
    () => ({ status, notebooks, errorMessage, reload, refresh, create, update, remove }),
    [status, notebooks, errorMessage, reload, refresh, create, update, remove],
  );

  return <NotebooksContext value={value}>{children}</NotebooksContext>;
}
