import { useMemo } from 'react';
import { createDemoRecords } from '@/lib/demo-data';
import { buildWorkspace, recordsFromNotebooks } from '@/lib/workspace';
import type { WorkspaceView } from '@/types/domain';
import { useDemoMode } from './use-demo-mode';
import { useNotebooks } from './use-notebooks';

const noop = () => {};

/**
 * Single data seam for the UI.
 * - Demo mode ON: fictitious records, flagged with `isDemo: true`.
 * - Demo mode OFF: the signed-in user's real records, loaded from the API.
 */
export function useWorkspaceData(): WorkspaceView {
  const { enabled } = useDemoMode();
  const { status, notebooks, errorMessage, reload } = useNotebooks();

  return useMemo(() => {
    if (enabled) {
      return {
        ...buildWorkspace(createDemoRecords(), true),
        status: 'ready',
        errorMessage: null,
        reload: noop,
      };
    }
    return {
      ...buildWorkspace(recordsFromNotebooks(notebooks), false),
      status,
      errorMessage,
      reload,
    };
  }, [enabled, notebooks, status, errorMessage, reload]);
}
