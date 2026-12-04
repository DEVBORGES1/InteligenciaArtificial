import { createContext } from 'react';
import type { DashboardDto } from '@/services/dashboard';

export interface DashboardState {
  /** Last aggregates received from `GET /dashboard` (null until the first answer). */
  data: DashboardDto | null;
  /** Refetches in the background; concurrent calls share one request. */
  refresh: () => void;
}

export const DashboardContext = createContext<DashboardState | null>(null);
