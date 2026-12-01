import { useMemo } from 'react';
import { createDemoRecords } from '@/lib/demo-data';
import { buildWorkspace, EMPTY_RECORDS } from '@/lib/workspace';
import type { WorkspaceData } from '@/types/domain';
import { useDemoMode } from './use-demo-mode';

/**
 * Single data seam for the UI.
 * - Demo mode ON: fictitious records, flagged with `isDemo: true`.
 * - Demo mode OFF: the user's real records. There is no persistence until the
 *   Supabase integration (Sprint 2), so the real workspace is empty for now and
 *   every page shows its empty state. Sprint 2 replaces EMPTY_RECORDS with API data.
 */
export function useWorkspaceData(): WorkspaceData {
  const { enabled } = useDemoMode();
  return useMemo(
    () =>
      enabled ? buildWorkspace(createDemoRecords(), true) : buildWorkspace(EMPTY_RECORDS, false),
    [enabled],
  );
}
