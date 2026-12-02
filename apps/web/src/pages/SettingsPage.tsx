import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { ApiError, getHealth, type HealthStatus } from '@/services/api';

type HealthState =
  { kind: 'loading' } | { kind: 'ok'; health: HealthStatus } | { kind: 'error'; message: string };

export function SettingsPage() {
  const [state, setState] = useState<HealthState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    getHealth()
      .then((health) => !cancelled && setState({ kind: 'ok', health }))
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
  }, []);

  return (
    <>
      <PageHeader title="Configurações" description="Estado do sistema e integrações." />
      <Card aria-busy={state.kind === 'loading'}>
        <h2 className="mb-4 font-semibold">Integrações</h2>
        {state.kind === 'loading' && (
          <div className="space-y-3">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
          </div>
        )}
        {state.kind === 'error' && <p className="text-sm text-primary-light">{state.message}</p>}
        {state.kind === 'ok' && (
          <dl className="space-y-3 text-sm">
            <Row label="API" value={`/api/v1 · ${state.health.environment}`} ok />
            <Row
              label="Supabase"
              value={state.health.integrations.supabase ? 'Configurado' : 'Não configurado'}
              ok={state.health.integrations.supabase}
            />
            <Row
              label="Gemini"
              value={state.health.integrations.gemini ? 'Configurado' : 'Não configurado'}
              ok={state.health.integrations.gemini}
            />
          </dl>
        )}
      </Card>
    </>
  );
}

function Row({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="flex items-center gap-2 font-medium">
        <span
          className={`size-2 rounded-full ${ok ? 'bg-emerald-500' : 'bg-primary-light'}`}
          aria-hidden
        />
        {label}
      </dt>
      <dd className="text-muted">{value}</dd>
    </div>
  );
}
