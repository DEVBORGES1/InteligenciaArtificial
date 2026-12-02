import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { AuthCard } from '@/components/auth/auth-card';
import { FullScreenLoader } from '@/components/auth/full-screen-loader';
import { SetupRequired } from '@/components/auth/setup-required';
import { ROUTES } from '@/components/layout/nav-items';
import { Button } from '@/components/ui/button';
import { FormError, TextField } from '@/components/ui/text-field';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { MIN_PASSWORD_LENGTH, validateNewPassword } from '@/lib/validation';

/** Opened from the e-mail link: the link creates a session to change the password. */
export function ResetPasswordPage() {
  const { status, updatePassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string | null; confirm?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === 'loading') return <FullScreenLoader />;
  if (status === 'unconfigured') return <SetupRequired />;
  if (status === 'signed-out') {
    return (
      <AuthCard
        title="Link inválido ou expirado"
        footer={
          <Link to={ROUTES.login} className="font-medium text-primary-light hover:underline">
            Voltar para o login
          </Link>
        }
      >
        <p className="text-sm text-muted">
          Este link de redefinição não é mais válido.{' '}
          <Link to={ROUTES.forgotPassword} className="text-primary-light hover:underline">
            Solicite um novo link
          </Link>
          .
        </p>
      </AuthCard>
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const next = {
      password: validateNewPassword(password),
      confirm: confirm === password ? null : 'As senhas não conferem.',
    };
    setErrors(next);
    setFormError(null);
    if (next.password || next.confirm) return;

    setSubmitting(true);
    try {
      await updatePassword(password);
      showToast({ title: 'Senha alterada', variant: 'success' });
      navigate(ROUTES.dashboard, { replace: true });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível alterar a senha.');
      setSubmitting(false);
    }
  }

  return (
    <AuthCard title="Nova senha" description="Escolha uma nova senha para sua conta.">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />
        <TextField
          label="Nova senha"
          type="password"
          name="password"
          autoComplete="new-password"
          hint={`Ao menos ${MIN_PASSWORD_LENGTH} caracteres, com letras e números.`}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <TextField
          label="Confirmar nova senha"
          type="password"
          name="confirm"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          error={errors.confirm}
        />
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Salvando…' : 'Salvar nova senha'}
        </Button>
      </form>
    </AuthCard>
  );
}
