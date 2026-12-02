import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { AuthCard } from '@/components/auth/auth-card';
import { ROUTES } from '@/components/layout/nav-items';
import { Button } from '@/components/ui/button';
import { FormError, TextField } from '@/components/ui/text-field';
import { useAuth } from '@/hooks/use-auth';
import { validateEmail } from '@/lib/validation';

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const invalid = validateEmail(email);
    setError(invalid);
    setFormError(null);
    if (invalid) return;

    setSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Não foi possível enviar o link.');
    } finally {
      setSubmitting(false);
    }
  }

  const backToLogin = (
    <Link to={ROUTES.login} className="font-medium text-primary-light hover:underline">
      Voltar para o login
    </Link>
  );

  if (sent) {
    return (
      <AuthCard title="Verifique seu e-mail" footer={backToLogin}>
        {/* Mesma resposta exista ou não a conta: não revela quais e-mails estão cadastrados. */}
        <p className="text-sm text-muted">
          Se existir uma conta com <strong className="text-fg">{email.trim()}</strong>, você
          receberá um link para criar uma nova senha em instantes.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Recuperar senha"
      description="Informe seu e-mail para receber um link de redefinição."
      footer={backToLogin}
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
          error={error}
        />
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Enviando…' : 'Enviar link'}
        </Button>
      </form>
    </AuthCard>
  );
}
