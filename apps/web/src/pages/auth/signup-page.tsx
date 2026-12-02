import { MailCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { AuthCard } from '@/components/auth/auth-card';
import { ROUTES } from '@/components/layout/nav-items';
import { Button, ButtonLink } from '@/components/ui/button';
import { FormError, TextField } from '@/components/ui/text-field';
import { useAuth } from '@/hooks/use-auth';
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
      footer={
        <>
          Já tem conta?{' '}
          <Link to={ROUTES.login} className="font-medium text-primary-light hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />
        <TextField
          label="Nome"
          name="name"
          autoComplete="name"
          maxLength={120}
          value={form.name}
          onChange={set('name')}
          error={errors.name}
        />
        <TextField
          label="E-mail"
          type="email"
          name="email"
          autoComplete="email"
          value={form.email}
          onChange={set('email')}
          error={errors.email}
        />
        <TextField
          label="Senha"
          type="password"
          name="password"
          autoComplete="new-password"
          hint={`Ao menos ${MIN_PASSWORD_LENGTH} caracteres, com letras e números.`}
          value={form.password}
          onChange={set('password')}
          error={errors.password}
        />
        <TextField
          label="Confirmar senha"
          type="password"
          name="confirm"
          autoComplete="new-password"
          value={form.confirm}
          onChange={set('confirm')}
          error={errors.confirm}
        />
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </form>
    </AuthCard>
  );
}
