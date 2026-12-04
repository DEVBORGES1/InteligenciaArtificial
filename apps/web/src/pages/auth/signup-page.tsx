import { ArrowRight, MailCheck, NotebookPen } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { AuthCard } from '@/components/auth/auth-card';
import { ROUTES } from '@/components/layout/nav-items';
import { Button, ButtonLink } from '@/components/ui/button';
import { FormError, TextField } from '@/components/ui/text-field';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/cn';
import { MIN_PASSWORD_LENGTH, validateEmail, validateNewPassword } from '@/lib/validation';

interface Errors {
  name?: string | null;
  email?: string | null;
  password?: string | null;
  confirm?: string | null;
}

export function SignupPage() {
  const { signUp } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const set = (field: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const next: Errors = {
      name: form.name.trim() ? null : 'Informe seu nome.',
      email: validateEmail(form.email),
      password: validateNewPassword(form.password),
      confirm: form.confirm === form.password ? null : 'As senhas não conferem.',
    };
    setErrors(next);
    setFormError(null);
    if (Object.values(next).some(Boolean)) return;

    setSubmitting(true);
    try {
      const email = form.email.trim();
      const { needsConfirmation } = await signUp({
        name: form.name.trim(),
        email,
        password: form.password,
      });
      // Sem confirmação pendente a sessão já existe e o guard leva ao app.
      if (needsConfirmation) setSentTo(email);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível criar a conta.');
    } finally {
      setSubmitting(false);
    }
  }

  if (sentTo) {
    return (
      <AuthCard title="Confirme seu e-mail">
        <div className="space-y-4 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-primary/30 bg-primary-subtle text-primary-light">
            <MailCheck className="size-6" aria-hidden />
          </span>
          <p className="text-sm text-muted">
            Enviamos um link de confirmação para <strong className="text-fg">{sentTo}</strong>. Abra
            o e-mail e clique no link para ativar sua conta. Depois, é só entrar.
          </p>
          <ButtonLink to={ROUTES.login} variant="secondary" className="w-full">
            Ir para o login
          </ButtonLink>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Criar conta"
      description="Organize seus materiais e estude com a ajuda da IA."
      topLink={{ prompt: 'Já tem conta?', label: 'Entrar', to: ROUTES.login }}
      bubble={{
        icon: NotebookPen,
        title: 'Vamos criar seu primeiro caderno?',
        subtitle: 'PDF · DOCX · PPTX · TXT · MD · URL',
      }}
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
        <FormError message={formError} />
        <TextField
          className="h-11 text-sm"
          label="Nome"
          name="name"
          autoComplete="name"
          placeholder="Como devemos te chamar?"
          maxLength={120}
          value={form.name}
          onChange={set('name')}
          error={errors.name}
        />
        <TextField
          className="h-11 text-sm"
          label="E-mail"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="voce@email.com"
          value={form.email}
          onChange={set('email')}
          error={errors.email}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField
            className="h-11 text-sm"
            label="Senha"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="Crie uma senha"
            value={form.password}
            onChange={set('password')}
            error={errors.password}
          />
          <TextField
            className="h-11 text-sm"
            label="Confirmar senha"
            type="password"
            name="confirm"
            autoComplete="new-password"
            placeholder="Repita a senha"
            value={form.confirm}
            onChange={set('confirm')}
            error={errors.confirm}
          />
        </div>
        <ul className="flex flex-wrap gap-1.5" aria-label="Requisitos da senha">
          {[
            {
              label: `${MIN_PASSWORD_LENGTH}+ caracteres`,
              ok: form.password.length >= MIN_PASSWORD_LENGTH,
            },
            { label: 'Letras', ok: /[A-Za-z]/.test(form.password) },
            { label: 'Números', ok: /\d/.test(form.password) },
          ].map((rule) => (
            <li
              key={rule.label}
              className={cn(
                'inline-flex h-6 items-center gap-[5px] rounded-full border px-[9px] text-[11.5px] whitespace-nowrap',
                rule.ok
                  ? 'border-success/22 bg-success/8 text-success'
                  : 'border-border bg-[#202020] text-[#bdbdbd]',
              )}
            >
              <span
                aria-hidden
                className={cn('size-1.5 rounded-full', rule.ok ? 'bg-success' : 'bg-[#6f6f6f]')}
              />
              {rule.label}
              <span className="sr-only">{rule.ok ? ' (ok)' : ' (pendente)'}</span>
            </li>
          ))}
        </ul>
        <Button
          type="submit"
          size="lg"
          className="h-[46px] w-full rounded-xl text-[14.5px]"
          disabled={submitting}
        >
          {submitting ? 'Criando conta…' : 'Criar conta grátis'}
          {!submitting && <ArrowRight />}
        </Button>
      </form>
    </AuthCard>
  );
}
