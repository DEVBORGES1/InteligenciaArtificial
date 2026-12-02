import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { AuthCard } from '@/components/auth/auth-card';
import { ROUTES } from '@/components/layout/nav-items';
import { Button } from '@/components/ui/button';
import { FormError, TextField } from '@/components/ui/text-field';
import { useAuth } from '@/hooks/use-auth';
import { validateEmail } from '@/lib/validation';

export function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const next = {
      email: validateEmail(email),
      password: password ? null : 'Informe sua senha.',
    };
    setErrors(next);
    setFormError(null);
    if (next.email || next.password) return;

    setSubmitting(true);
    try {
      // Sucesso: o guard da rota redireciona quando a sessão é criada.
      await signIn(email.trim(), password);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível entrar.');
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Entrar"
      description="Acesse seus cadernos e continue estudando."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link to={ROUTES.signup} className="font-medium text-primary-light hover:underline">
            Criar conta
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />
        <TextField
          label="E-mail"
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <TextField
          label="Senha"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <div className="flex justify-end">
          <Link
            to={ROUTES.forgotPassword}
            className="text-sm text-muted hover:text-fg hover:underline"
          >
            Esqueci minha senha
          </Link>
        </div>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </AuthCard>
  );
}
