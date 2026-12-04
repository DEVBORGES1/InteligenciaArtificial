import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { AuthCard } from '@/components/auth/auth-card';
import { ROUTES } from '@/components/layout/nav-items';
import { Button } from '@/components/ui/button';
import { controlStyles, FormError, TextField } from '@/components/ui/text-field';
import { cn } from '@/lib/cn';
import { useAuth } from '@/hooks/use-auth';
import { validateEmail } from '@/lib/validation';

export function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
      topLink={{ prompt: 'Ainda não tem conta?', label: 'Criar conta', to: ROUTES.signup }}
      bubble={{
        icon: ShieldCheck,
        title: 'Pergunte. Eu cito a página.',
        subtitle: 'Entre para continuar de onde parou',
      }}
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <FormError message={formError} />
        <TextField
          className="h-11 text-sm"
          label="E-mail"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="voce@email.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <div className="flex flex-col gap-[7px]">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="login-password" className="text-[12.5px] text-[#a1a1a1]">
              Senha
            </label>
            <Link
              to={ROUTES.forgotPassword}
              className="text-[12.5px] !text-[#929292] hover:!text-fg"
            >
              Esqueci minha senha
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="Sua senha"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              className={cn(
                controlStyles,
                'h-11 pr-11 text-sm',
                errors.password ? 'border-danger' : 'border-[#2e2e2e]',
              )}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((value) => !value)}
              className="absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-lg text-[#7c7c7c] transition-colors hover:bg-raised-hover hover:text-fg"
            >
              {showPassword ? <EyeOff className="size-[15px]" /> : <Eye className="size-[15px]" />}
            </button>
          </div>
          {errors.password && (
            <p id="login-password-error" className="text-[11.5px] text-danger">
              {errors.password}
            </p>
          )}
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-[46px] w-full rounded-xl text-[14.5px]"
          disabled={submitting}
        >
          {submitting ? 'Entrando…' : 'Entrar'}
          {!submitting && <ArrowRight />}
        </Button>
      </form>
    </AuthCard>
  );
}
