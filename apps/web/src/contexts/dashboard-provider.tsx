import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { dashboardApi, type DashboardDto } from '@/services/dashboard';
import { DashboardContext } from './dashboard-context';

/**
 * Aggregated study data shared by the shell (sidebar counters) and the pages.
 * Pages ask for a refresh when they open, so what they show is current, and
 * the sidebar reuses the same answer instead of making its own request.
 */
export function DashboardProvider({ children }: { children: ReactNode }) {
  const { enabled: demo } = useDemoMode();
  const [data, setData] = useState<DashboardDto | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(() => {
    if (demo || inFlight.current) return;
    inFlight.current = dashboardApi
      .get()
      .then((next) => {
        if (mounted.current) setData(next);
      })
      .catch(() => {
        // Aggregates are optional: keep what is already shown.
      })
      .finally(() => {
        inFlight.current = null;
      });
  }, [demo]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ data, refresh }), [data, refresh]);
  return <DashboardContext value={value}>{children}</DashboardContext>;
}
