import { useCallback, useEffect, useState } from 'react';
import type { LoadStatus } from '@/contexts/notebooks-context';
import { createDemoMaterials, createDemoSources } from '@/lib/demo-data';
import { ApiError } from '@/services/api';
import { isInProgress, sourcesApi, type SourceDto } from '@/services/sources';
import { studyApi, type MaterialSummaryDto } from '@/services/study';
import { useDemoMode } from './use-demo-mode';
import { useNotebooks } from './use-notebooks';

const POLL_MS = 3000;

const message = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Não foi possível carregar a biblioteca.';

/**
 * Sources and generated materials of every notebook (library, dashboard,
 * "Resumos e guias"). With `poll`, sources being processed are refreshed
 * until they finish. In demo mode, fictitious lists are returned.
 */
export function useLibrary({ poll = false }: { poll?: boolean } = {}) {
  const { enabled: demo } = useDemoMode();
  const { refresh: refreshNotebooks } = useNotebooks();
  const [sources, setSources] = useState<SourceDto[]>([]);
  const [materials, setMaterials] = useState<MaterialSummaryDto[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (demo) return;
    let active = true;
    Promise.all([sourcesApi.listAll(), studyApi.listAllMaterials()])
      .then(([nextSources, nextMaterials]) => {
        if (!active) return;
        setSources(nextSources);
        setMaterials(nextMaterials);
        setErrorMessage(null);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMessage(message(error));
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [demo, reloadKey]);

  const hasActive = !demo && sources.some(isInProgress);
  useEffect(() => {
    if (!poll || !hasActive) return;
    const timer = window.setInterval(() => {
      sourcesApi
        .listAll()
        .then((data) => {
          setSources(data);
          if (!data.some(isInProgress)) refreshNotebooks();
        })
        .catch(() => {
          // Transient failure while polling: keep the last known list.
        });
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [poll, hasActive, refreshNotebooks]);

  const reload = useCallback(() => {
    setStatus('loading');
    setReloadKey((key) => key + 1);
  }, []);

  const removeSource = useCallback(
    async (id: string) => {
      await sourcesApi.remove(id);
      setSources((current) => current.filter((item) => item.id !== id));
      refreshNotebooks();
    },
    [refreshNotebooks],
  );

  const reprocessSource = useCallback(async (id: string) => {
    const updated = await sourcesApi.reprocess(id);
    setSources((current) => current.map((item) => (item.id === id ? updated : item)));
  }, []);

  const removeMaterial = useCallback(async (id: string) => {
    await studyApi.removeMaterial(id);
    setMaterials((current) => current.filter((item) => item.id !== id));
  }, []);

  if (demo) {
    return {
      isDemo: true,
      sources: createDemoSources(),
      materials: createDemoMaterials(),
      status: 'ready' as LoadStatus,
      errorMessage: null,
      reload,
      removeSource,
      reprocessSource,
      removeMaterial,
    };
  }
  return {
    isDemo: false,
    sources,
    materials,
    status,
    errorMessage,
    reload,
    removeSource,
    reprocessSource,
    removeMaterial,
  };
}

export type LibraryState = ReturnType<typeof useLibrary>;
