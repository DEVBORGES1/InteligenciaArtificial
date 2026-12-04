import { useEffect, useMemo, useState } from 'react';
import { createDemoRecords } from '@/lib/demo-data';
import { buildWorkspace, mergeDashboard, recordsFromNotebooks } from '@/lib/workspace';
import { dashboardApi, type DashboardDto } from '@/services/dashboard';
import type { WorkspaceView } from '@/types/domain';
import { useDemoMode } from './use-demo-mode';
import { useNotebooks } from './use-notebooks';

const noop = () => {};

/**
 * Single data seam for the UI.
 * - Demo mode ON: fictitious records, flagged with `isDemo: true`.
 * - Demo mode OFF: the signed-in user's real records — notebooks from the
 *   notebooks context plus flashcards, quizzes, topics and activity from
 *   `GET /dashboard`, loaded when the page opens. If that request fails the
 *   page still shows the notebooks (the extra data is simply empty).
 */
export function useWorkspaceData({ aggregates = true } = {}): WorkspaceView {
  const { enabled } = useDemoMode();
  const { status, notebooks, errorMessage, reload } = useNotebooks();
  const [dashboard, setDashboard] = useState<DashboardDto | null>(null);

  useEffect(() => {
    if (enabled || !aggregates) return;
    let active = true;
    dashboardApi
      .get()
      .then((data) => active && setDashboard(data))
      .catch(() => {
        // Aggregates are optional: keep what is already shown.
      });
    return () => {
      active = false;
    };
  }, [enabled, aggregates]);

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
      ...buildWorkspace(dashboard ? mergeDashboard(base, dashboard) : base, false),
      status,
      errorMessage,
      reload,
    };
  }, [enabled, notebooks, dashboard, status, errorMessage, reload]);
}
