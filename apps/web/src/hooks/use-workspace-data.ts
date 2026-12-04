import { use, useEffect, useMemo } from 'react';
import { DashboardContext } from '@/contexts/dashboard-context';
import { createDemoRecords } from '@/lib/demo-data';
import { buildWorkspace, mergeDashboard, recordsFromNotebooks } from '@/lib/workspace';
import type { WorkspaceView } from '@/types/domain';
import { useDemoMode } from './use-demo-mode';
import { useNotebooks } from './use-notebooks';

const noop = () => {};

/**
 * Single data seam for the UI.
 * - Demo mode ON: fictitious records, flagged with `isDemo: true`.
 * - Demo mode OFF: the signed-in user's real records — notebooks from the
 *   notebooks context plus flashcards, quizzes, topics and activity from
 *   `GET /dashboard`. With `refresh` (the default) the aggregates are fetched
 *   again when the page opens. If that request fails the page still shows the
 *   notebooks (the extra data is simply empty).
 */
export function useWorkspaceData({ refresh = true } = {}): WorkspaceView {
  const { enabled } = useDemoMode();
  const { status, notebooks, errorMessage, reload } = useNotebooks();
  const dashboard = use(DashboardContext);
  const refreshAggregates = dashboard?.refresh;
  const data = dashboard?.data ?? null;

  useEffect(() => {
    if (refresh && !enabled) refreshAggregates?.();
  }, [refresh, enabled, refreshAggregates]);

  return useMemo(() => {
    if (enabled) {
      return {
        ...buildWorkspace(createDemoRecords(), true),
        status: 'ready',
        errorMessage: null,
        reload: noop,
      };
    }
    const base = recordsFromNotebooks(notebooks);
    return {
      ...buildWorkspace(data ? mergeDashboard(base, data) : base, false),
      status,
      errorMessage,
      reload,
    };
  }, [enabled, notebooks, data, status, errorMessage, reload]);
}

/** Asks the shared aggregates to refresh (e.g. after generating flashcards). */
export function useRefreshAggregates(): () => void {
  return use(DashboardContext)?.refresh ?? noop;
}
