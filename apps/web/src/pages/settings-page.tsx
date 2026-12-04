import { LogOut, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SectionCard } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { FormError } from '@/components/ui/text-field';
import { useApiHealth } from '@/hooks/use-api-health';
import { useAuth } from '@/hooks/use-auth';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { useToast } from '@/hooks/use-toast';

export function SettingsPage() {
  const { enabled, setEnabled } = useDemoMode();
  const { showToast } = useToast();

  function toggleDemo(next: boolean) {
    setEnabled(next);
    showToast(
      next
        ? {
            title: 'Modo demonstração ativado',
            description: 'Dados fictícios serão exibidos e sinalizados com o selo “Demo”.',
            variant: 'success',
          }
        : { title: 'Modo demonstração desativado', variant: 'success' },
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Configurações"
        description="Preferências da aplicação e estado do sistema."
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard titleId="preferences-title" title="Preferências">
          <div className="flex items-start justify-between gap-6">
            <div>
              <label htmlFor="demo-mode" className="font-medium">
                Modo demonstração
              </label>
              <p className="mt-0.5 text-sm text-muted">
                Preenche a interface com dados fictícios para apresentação. Todo conteúdo fictício é
                identificado com o selo “Demo”.
              </p>
            </div>
            <Switch
              id="demo-mode"
              checked={enabled}
              onCheckedChange={toggleDemo}
              label="Modo demonstração"
            />
          </div>
        </SectionCard>

        <AccountSection />

        <SystemStatus />
      </div>
    </div>
  );
}

function AccountSection() {
  const { user, signOut } = useAuth();
  const { showToast } = useToast();

  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      showToast({
        title: 'Não foi possível sair',
        description: error instanceof Error ? error.message : undefined,
        variant: 'error',
      });
    }
  }

  return (
    <SectionCard
      titleId="account-title"
      title="Conta"
      actions={
        <Button variant="secondary" size="sm" onClick={handleSignOut}>
          <LogOut /> Sair
        </Button>
      }
    >
      <NameForm key={user?.displayName} initial={user?.displayName ?? ''} />
      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">E-mail</dt>
          <dd className="truncate font-medium">{user?.email}</dd>
        </div>
      </dl>
    </SectionCard>
  );
}

function NameForm({ initial }: { initial: string }) {
  const { updateDisplayName } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = name.trim();

  async function save() {
    if (!trimmed) {
      setError('Informe seu nome.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateDisplayName(trimmed);
      showToast({ title: 'Nome atualizado', variant: 'success' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label className="min-w-48 flex-1 space-y-1 text-sm">
        <span className="text-muted">Nome</span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          className="block h-10 w-full rounded-xl border border-border bg-card px-3 text-fg"
        />
      </label>
      <Button type="submit" size="sm" disabled={busy || trimmed === initial}>
        {busy ? 'Salvando…' : 'Salvar'}
      </Button>
      {error && (
        <div className="w-full">
          <FormError message={error} />
        </div>
      )}
    </form>
  );
}

function SystemStatus() {
  const { state, retry } = useApiHealth();

  return (
    <SectionCard
      titleId="system-title"
      title="Estado do sistema"
      description="Verificado agora junto à API."
      actions={
        <Button variant="ghost" size="sm" onClick={retry} aria-label="Verificar novamente">
          <RefreshCw />
        </Button>
      }
    >
      {state.kind === 'loading' && (
        <div className="space-y-3" role="status" aria-label="Verificando">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-5/6" />
          <Skeleton className="h-5 w-4/6" />
        </div>
      )}
      {state.kind === 'error' && <StatusRow label="API" ok={false} detail={state.message} />}
      {state.kind === 'ok' && (
        <div className="space-y-3">
          <StatusRow label="API" ok detail={`Online · ${state.health.environment}`} />
          <StatusRow
            label="Banco de dados (Supabase)"
            ok={state.health.integrations.supabase}
            detail={state.health.integrations.supabase ? 'Configurado' : 'Não configurado'}
          />
          <StatusRow
            label="Inteligência artificial (Gemini)"
            ok={state.health.integrations.gemini}
            detail={state.health.integrations.gemini ? 'Configurado' : 'Não configurado'}
          />
        </div>
      )}
    </SectionCard>
  );
}

function StatusRow({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="flex items-center gap-2 font-medium">
        <span className={`size-2 rounded-full ${ok ? 'bg-success' : 'bg-danger'}`} aria-hidden />
        {label}
      </span>
      <Badge tone={ok ? 'success' : 'neutral'}>{detail}</Badge>
    </div>
  );
}
