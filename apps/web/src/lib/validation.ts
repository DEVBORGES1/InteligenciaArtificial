const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

export function validateEmail(value: string): string | null {
  if (!value.trim()) return 'Informe seu e-mail.';
  return EMAIL.test(value.trim()) ? null : 'Informe um e-mail válido.';
}

export function validateNewPassword(value: string): string | null {
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `A senha deve ter ao menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Use letras e números na senha.';
  return null;
}

export function validateNotebookTitle(value: string): string | null {
  const title = value.trim();
  if (!title) return 'Informe um título.';
  return title.length > 200 ? 'O título deve ter no máximo 200 caracteres.' : null;
}
