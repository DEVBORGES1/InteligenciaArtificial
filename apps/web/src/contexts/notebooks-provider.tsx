import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { coverSources, makeCoverVariants, preloadImage } from '@/lib/covers';
import { ApiError } from '@/services/api';
import { coversApi, notebooksApi, type NotebookDto } from '@/services/notebooks';
import type { NotebookCover } from '@/types/domain';
import {
  NotebooksContext,
  type CoverChange,
  type LoadStatus,
  type NotebooksState,
} from './notebooks-context';

/** What the interface shows while a cover change is being saved. */
function optimisticCover(current: NotebookCover | null, change: CoverChange): NotebookCover | null {
  switch (change.kind) {
    case 'file':
      return {
        type: 'image',
        url: change.previewUrl,
        thumbUrl: change.previewUrl,
        displayUrl: change.previewUrl,
        positionX: change.positionX,
        positionY: change.positionY,
        pending: true,
      };
    case 'preset':
      return {
        type: 'preset',
        preset: change.preset,
        positionX: change.positionX,
        positionY: change.positionY,
        pending: true,
      };
    case 'position':
      return current && { ...current, positionX: change.positionX, positionY: change.positionY };
    case 'remove':
      return null;
  }
}

async function persistCover(id: string, change: CoverChange): Promise<NotebookDto> {
  if (change.kind === 'remove') return coversApi.remove(id);
  const position = { positionX: change.positionX, positionY: change.positionY };
  switch (change.kind) {
    case 'file': {
      const variants = await makeCoverVariants(change.file);
      return coversApi.upload(id, change.file, variants, position);
    }
    case 'preset':
      return coversApi.setPreset(id, change.preset, position);
    case 'position':
      return coversApi.setPosition(id, position);
  }
}

const byRecentUpdate = (a: NotebookDto, b: NotebookDto) => b.updatedAt.localeCompare(a.updatedAt);

/** Cadernos do usuário autenticado, carregados da API. */
export function NotebooksProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [notebooks, setNotebooks] = useState<NotebookDto[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Latest list for actions that need the state before an optimistic change.
  const notebooksRef = useRef(notebooks);
  useEffect(() => {
    notebooksRef.current = notebooks;
  }, [notebooks]);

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

  const saveCover = useCallback<NotebooksState['saveCover']>(async (id, change) => {
    const previous = notebooksRef.current.find((item) => item.id === id)?.cover ?? null;
    const optimistic = optimisticCover(previous, change);
    setNotebooks((current) =>
      current.map((item) => (item.id === id ? { ...item, cover: optimistic } : item)),
    );

    try {
      const saved = await persistCover(id, change);
      // Swap to the stored image only once it is loaded, so the cover does not blink.
      if (saved.cover) await preloadImage(coverSources(saved.cover, 'display').src);
      setNotebooks((current) =>
        current.map((item) => (item.id === id ? saved : item)).toSorted(byRecentUpdate),
      );
      return saved;
    } catch (error) {
      // Back to the previous cover, unless another change replaced it meanwhile.
      setNotebooks((current) =>
        current.map((item) =>
          item.id === id && item.cover === optimistic ? { ...item, cover: previous } : item,
        ),
      );
      throw error;
    } finally {
      if (change.kind === 'file') URL.revokeObjectURL(change.previewUrl);
    }
  }, []);

  const value = useMemo(
    () => ({ status, notebooks, errorMessage, reload, refresh, create, update, remove, saveCover }),
    [status, notebooks, errorMessage, reload, refresh, create, update, remove, saveCover],
  );

  return <NotebooksContext value={value}>{children}</NotebooksContext>;
}
