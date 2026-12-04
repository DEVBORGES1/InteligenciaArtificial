import {
  KeyRound,
  LogOut,
  RefreshCw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { FormError } from '@/components/ui/text-field';
import { Switch } from '@/components/ui/switch';
import { useApiHealth } from '@/hooks/use-api-health';
import { useAuth } from '@/hooks/use-auth';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';

type Tab = 'perfil' | 'preferencias' | 'conta' | 'sistema';

const TABS: { value: Tab; label: string; icon: LucideIcon }[] = [
  { value: 'perfil', label: 'Perfil', icon: UserRound },
  { value: 'preferencias', label: 'Preferências', icon: SlidersHorizontal },
  { value: 'conta', label: 'Conta e segurança', icon: ShieldCheck },
  { value: 'sistema', label: 'Estado do sistema', icon: Server },
];

const isTab = (value: string | null): value is Tab => TABS.some((tab) => tab.value === value);

function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cn('overflow-hidden rounded-2xl border border-[#262626] bg-inset', className)}
    >
      {children}
    </section>
  );
}

/** Profile, preferences, account security and system status, in tabs (`?aba=`). */
export function SettingsPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('aba');
  const tab: Tab = isTab(requested) ? requested : 'perfil';

  function select(next: Tab) {
    setParams({ aba: next }, { replace: true });
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const index = TABS.findIndex((item) => item.value === tab);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? TABS.length - 1
          : (index +
              (event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1) +
              TABS.length) %
            TABS.length;
    select(TABS[next]!.value);
    document.getElementById(`settings-tab-${TABS[next]!.value}`)?.focus();
  }

  return (
    <div className="mx-auto flex max-w-[1000px] flex-col gap-[18px]">
      <PageHeader
        title="Configurações"
        description="Perfil, preferências da aplicação e estado do sistema."
      />
      <div className="grid items-start gap-5 md:grid-cols-[220px_1fr]">
        <div
          role="tablist"
          aria-label="Seções das configurações"
          aria-orientation="vertical"
          onKeyDown={onKeyDown}
          className="scrollbar-none flex gap-0.5 overflow-x-auto md:flex-col"
        >
          {TABS.map((item) => {
            const active = item.value === tab;
            return (
              <button
                key={item.value}
                id={`settings-tab-${item.value}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="settings-panel"
                tabIndex={active ? 0 : -1}
                onClick={() => select(item.value)}
                className={cn(
                  'flex h-[38px] shrink-0 items-center gap-2.5 rounded-[10px] px-3 text-left text-[13.5px] whitespace-nowrap transition-colors',
                  active ? 'bg-raised text-fg' : 'text-[#a1a1a1] hover:bg-[#1a1a1a] hover:text-fg',
                )}
              >
                <item.icon
                  className={cn('size-4', active ? 'text-primary' : 'text-icon')}
                  aria-hidden
                />
                {item.label}
              </button>
            );
          })}
        </div>
        <div
          id="settings-panel"
          role="tabpanel"
          aria-labelledby={`settings-tab-${tab}`}
          className="min-w-0 animate-fade-in"
          key={tab}
        >
          {tab === 'perfil' && <ProfileSection />}
          {tab === 'preferencias' && <PreferencesSection />}
          {tab === 'conta' && <AccountSection />}
          {tab === 'sistema' && <SystemStatus />}
        </div>
      </div>
    </div>
  );
}

function ProfileSection() {
  const { user } = useAuth();
  const name = user?.displayName ?? '';
  return (
    <Panel>
      <div className="flex items-center gap-4 border-b border-[#222] p-[22px]">
        <span
          aria-hidden
          className="flex size-14 items-center justify-center rounded-full border border-primary/35 bg-primary-subtle text-xl font-semibold text-primary-light"
        >
          {name.trim().charAt(0).toUpperCase() || '?'}
        </span>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold">{name}</p>
          <p className="mt-0.5 text-[13px] text-subtle">Conta criada com e-mail e senha</p>
        </div>
      </div>
      <div className="border-b border-divider px-[22px] py-4">
        <NameForm key={name} initial={name} />
      </div>
      <dl className="px-[22px] pt-1.5 pb-2.5">
        <div className="flex justify-between gap-4 py-3.5 text-[13.5px]">
          <dt className="text-muted">E-mail</dt>
          <dd className="truncate font-medium">{user?.email}</dd>
        </div>
      </dl>
    </Panel>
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
      <label className="min-w-48 flex-1 space-y-1 text-[13.5px]">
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

function PreferencesSection() {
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
    <Panel className="flex items-start justify-between gap-5 p-[22px]">
      <div>
        <label htmlFor="demo-mode" className="text-sm font-medium">
          Modo demonstração
        </label>
        <p className="mt-1 max-w-[520px] text-[13px] leading-normal text-muted">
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
    </Panel>
  );
}

function AccountSection() {
  const { user, signOut, requestPasswordReset } = useAuth();
  const { showToast } = useToast();
  const [sending, setSending] = useState(false);

  async function handleReset() {
    if (!user?.email) return;
    setSending(true);
    try {
      await requestPasswordReset(user.email);
      showToast({
        title: 'Link enviado',
        description: `Confira a caixa de entrada de ${user.email}.`,
        variant: 'success',
      });
    } catch (error) {
      showToast({
        title: 'Não foi possível enviar o link',
        description: error instanceof Error ? error.message : undefined,
        variant: 'error',
      });
    } finally {
      setSending(false);
    }
  }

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
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-divider px-[22px] py-[18px]">
        <div>
          <p className="text-sm font-medium">Senha</p>
          <p className="mt-0.5 text-[13px] text-muted">
            Enviaremos um link de redefinição para o seu e-mail.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void handleReset()} disabled={sending}>
          <KeyRound /> {sending ? 'Enviando…' : 'Redefinir senha'}
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 px-[22px] py-[18px]">
        <div>
          <p className="text-sm font-medium">Sessão</p>
          <p className="mt-0.5 text-[13px] text-muted">Encerrar a sessão neste dispositivo.</p>
        </div>
        <Button variant="danger" size="sm" onClick={() => void handleSignOut()}>
          <LogOut /> Sair da conta
        </Button>
      </div>
    </Panel>
  );
}

function SystemStatus() {
  const { state, retry } = useApiHealth();

  return (
    <Panel>
      <div className="flex items-center justify-between gap-4 border-b border-divider px-[22px] py-4">
        <div>
          <p className="text-sm font-medium">Estado do sistema</p>
          <p className="mt-0.5 text-[12.5px] text-muted">Verificado agora junto à API.</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={retry}
          disabled={state.kind === 'loading'}
          aria-label="Verificar novamente"
        >
          <RefreshCw className={cn(state.kind === 'loading' && 'animate-spin')} /> Verificar
        </Button>
      </div>
      {state.kind === 'loading' && (
        <div className="flex flex-col gap-3 px-[22px] py-4" role="status" aria-label="Verificando">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-5/6" />
          <Skeleton className="h-5 w-4/6" />
        </div>
      )}
      {state.kind === 'error' && <StatusRow label="API" ok={false} detail={state.message} />}
      {state.kind === 'ok' && (
        <>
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
        </>
      )}
    </Panel>
  );
}

function StatusRow({ label, ok, detail }: { label: string; ok: boolean; detail: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#1c1c1c] px-[22px] py-3.5 text-[13.5px] last:border-b-0">
      <span className="flex items-center gap-2.5">
        <span
          aria-hidden
          className={cn(
            'size-[7px] rounded-full',
            ok
              ? 'bg-success shadow-[0_0_0_3px_rgba(34,197,94,.12)]'
              : 'bg-danger shadow-[0_0_0_3px_rgba(229,57,37,.14)]',
          )}
        />
        {label}
      </span>
      <span
        className={cn(
          'rounded-md border px-2 py-[3px] font-mono text-[11px]',
          ok
            ? 'border-success/22 bg-success/8 text-success'
            : 'border-primary/30 bg-primary/8 text-primary-light',
        )}
      >
        {detail}
      </span>
    </div>
  );
}
