import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { DemoModeContext } from './demo-mode-context';

const STORAGE_KEY = 'docsense:demo-mode';

function readStored(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

/** Demonstration mode is OFF by default; the choice is remembered per browser. */
export function DemoModeProvider({
  children,
  initialEnabled,
}: {
  children: ReactNode;
  initialEnabled?: boolean;
}) {
  const [enabled, setEnabledState] = useState(() => initialEnabled ?? readStored());

  const setEnabled = useCallback((next: boolean) => {
    setEnabledState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    } catch {
      // Storage unavailable (private mode): keep the in-memory value only.
    }
  }, []);

  const value = useMemo(() => ({ enabled, setEnabled }), [enabled, setEnabled]);

  return <DemoModeContext value={value}>{children}</DemoModeContext>;
}
