import { AuthCard } from './auth-card';

/** Shown when the Supabase public variables are missing from the root .env. */
export function SetupRequired() {
  return (
    <AuthCard
      title="Configuração necessária"
      description="A autenticação ainda não foi configurada neste ambiente."
    >
      <div className="space-y-3 text-sm text-muted">
        <p>Defina estas variáveis no arquivo .env da raiz do projeto e reinicie o servidor:</p>
        <pre className="overflow-x-auto rounded-xl border border-border bg-surface p-3 text-xs text-fg">
          {'VITE_SUPABASE_URL=\nVITE_SUPABASE_ANON_KEY='}
        </pre>
        <p>Os valores ficam no painel do Supabase, em Project Settings → API Keys.</p>
      </div>
    </AuthCard>
  );
}
