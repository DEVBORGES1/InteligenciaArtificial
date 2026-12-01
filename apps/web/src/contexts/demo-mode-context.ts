import { createContext } from 'react';

export interface DemoModeValue {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
}

export const DemoModeContext = createContext<DemoModeValue | null>(null);
