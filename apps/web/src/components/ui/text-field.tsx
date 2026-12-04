import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Base look of every text control (inputs, textareas, selects). */
export const controlStyles =
  'w-full rounded-(--radius-control) border bg-inset px-3 text-[13.5px] text-fg transition-colors hover:border-border-hover focus:border-primary-light focus:outline-none disabled:opacity-60';

interface FieldProps {
  label: string;
  /** Shown after the label in a fainter tone, e.g. "(opcional)". */
  optional?: boolean;
  hint?: ReactNode;
  error?: string | null;
}

/** Label + hint + error around a control, wired with aria attributes. */
function Field({
  label,
  optional,
  hint,
  error,
  children,
}: FieldProps & {
  children: (control: {
    id: string;
    'aria-invalid'?: true;
    'aria-describedby'?: string;
    className: string;
  }) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className="flex flex-col gap-[7px]">
      <label htmlFor={id} className="text-[12.5px] text-[#a1a1a1]">
        {label}
        {optional && <span className="text-faint"> (opcional)</span>}
      </label>
      {children({
        id,
        ...(error && { 'aria-invalid': true as const }),
        ...(describedBy && { 'aria-describedby': describedBy }),
        className: cn(controlStyles, error ? 'border-danger' : 'border-[#2e2e2e]'),
      })}
      {hint && !error && (
        <p id={hintId} className="text-[11.5px] text-[#777]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-[11.5px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  optional,
  hint,
  error,
  className,
  ...props
}: FieldProps & ComponentProps<'input'>) {
  return (
    <Field label={label} optional={optional} hint={hint} error={error}>
      {(control) => (
        <input {...props} {...control} className={cn(control.className, 'h-10', className)} />
      )}
    </Field>
  );
}

export function TextAreaField({
  label,
  optional,
  hint,
  error,
  className,
  rows = 3,
  ...props
}: FieldProps & ComponentProps<'textarea'>) {
  return (
    <Field label={label} optional={optional} hint={hint} error={error}>
      {(control) => (
        <textarea
          rows={rows}
          {...props}
          {...control}
          className={cn(control.className, 'resize-y py-2.5 leading-normal', className)}
        />
      )}
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  className,
  children,
  ...props
}: FieldProps & ComponentProps<'select'>) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <select {...props} {...control} className={cn(control.className, 'h-10', className)}>
          {children}
        </select>
      )}
    </Field>
  );
}

/** Form-level error banner (announced to screen readers). */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-(--radius-control) border border-primary/35 bg-primary/8 px-3 py-2.5 text-[13px] text-primary-light"
    >
      {message}
    </p>
  );
}

/** Label used above custom controls (chips, pickers) inside forms. */
export function FieldLabel({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <span id={id} className="text-[12.5px] text-[#a1a1a1]">
      {children}
    </span>
  );
}
