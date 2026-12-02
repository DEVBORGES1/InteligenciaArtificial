import { useCallback, useEffect, useState } from 'react';
import { ApiError, getHealth, type HealthStatus } from '@/services/api';

export type ApiHealthState =
  { kind: 'loading' } | { kind: 'ok'; health: HealthStatus } | { kind: 'error'; message: string };

export function useApiHealth() {
  const [state, setState] = useState<ApiHealthState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getHealth()
      .then((health) => {
        if (!cancelled) setState({ kind: 'ok', health });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({
          kind: 'error',
          message: error instanceof ApiError ? error.message : 'Erro desconhecido.',
        });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ kind: 'loading' });
    setAttempt((value) => value + 1);
  }, []);

  return { state, retry };
}
