import { useEffect, useState } from 'react';
import { ApiError, getHealth, type HealthStatus } from '@/services/api';

type HealthState =
  { kind: 'loading' } | { kind: 'ok'; health: HealthStatus } | { kind: 'error'; message: string };

/**
 * Sprint 0 bootstrap screen: confirms the web app runs and can reach the API.
 * Replaced by the dashboard shell in Sprint 1.
 */
export function App() {
  const [state, setState] = useState<HealthState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    getHealth()
      .then((health) => !cancelled && setState({ kind: 'ok', health }))
      .catch((error: unknown) => {
        if (cancelled) return;
        const message = error instanceof ApiError ? error.message : 'Erro desconhecido.';
        setState({ kind: 'error', message });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.2em] text-primary-light uppercase">
          Sprint 0 · ambiente inicializado
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">DOCSENSE AI</h1>
        <p className="mt-1 text-muted">Transforme seus materiais em conhecimento.</p>

        <div className="mt-8 space-y-3 border-t border-border pt-6 text-sm">
          <StatusRow label="Frontend" ok detail="Vite + React em execução" />
          {state.kind === 'loading' && <StatusRow label="API" pending detail="Verificando…" />}
          {state.kind === 'error' && <StatusRow label="API" ok={false} detail={state.message} />}
          {state.kind === 'ok' && (
            <>
              <StatusRow label="API" ok detail={`/api/v1 · ${state.health.environment}`} />
              <StatusRow
                label="Supabase"
                ok={state.health.integrations.supabase}
                detail={state.health.integrations.supabase ? 'Configurado' : 'Não configurado'}
              />
              <StatusRow
                label="Gemini"
                ok={state.health.integrations.gemini}
                detail={state.health.integrations.gemini ? 'Configurado' : 'Não configurado'}
              />
            </>
          )}
        </div>
      </section>
    </main>
  );
}

function StatusRow({
  label,
  detail,
  ok = false,
  pending = false,
}: {
  label: string;
  detail: string;
  ok?: boolean;
  pending?: boolean;
}) {
  const dot = pending ? 'bg-muted animate-pulse' : ok ? 'bg-emerald-500' : 'bg-primary-light';
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="flex items-center gap-2 font-medium">
        <span className={`size-2 rounded-full ${dot}`} aria-hidden />
        {label}
      </span>
      <span className="truncate text-right text-muted">{detail}</span>
    </div>
  );
}
