import { isAuthError } from '@supabase/supabase-js';

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.',
  user_already_exists: 'Já existe uma conta com este e-mail.',
  email_exists: 'Já existe uma conta com este e-mail.',
  weak_password: 'Senha fraca. Use ao menos 8 caracteres, combinando letras e números.',
  same_password: 'A nova senha deve ser diferente da atual.',
  email_address_invalid: 'E-mail inválido.',
  validation_failed: 'Verifique os dados informados.',
  signup_disabled: 'Novos cadastros estão desativados no momento.',
  over_email_send_rate_limit: 'Muitos e-mails enviados. Aguarde alguns minutos e tente de novo.',
  over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.',
  session_not_found: 'Sua sessão expirou. Solicite um novo link.',
  otp_expired: 'O link expirou. Solicite um novo.',
};

/** Mensagem em português, segura para exibição, para um erro do Supabase Auth. */
export function authErrorMessage(error: unknown): string {
  if (isAuthError(error)) {
    if (error.code && MESSAGES[error.code]) return MESSAGES[error.code]!;
    if (error.name === 'AuthRetryableFetchError') {
      return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
    }
  }
  return 'Não foi possível concluir a operação. Tente novamente.';
}
