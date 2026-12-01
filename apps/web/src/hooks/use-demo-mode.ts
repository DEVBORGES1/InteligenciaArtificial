import { use } from 'react';
import { DemoModeContext } from '@/contexts/demo-mode-context';

export function useDemoMode() {
  const context = use(DemoModeContext);
  if (!context) throw new Error('useDemoMode must be used within <DemoModeProvider>');
  return context;
}
