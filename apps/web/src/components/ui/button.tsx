import type { ComponentProps } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { buttonStyles, type ButtonSize, type ButtonVariant } from './button-styles';

interface StyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant,
  size,
  className,
  type = 'button',
  ...props
}: ComponentProps<'button'> & StyleProps) {
  return <button type={type} className={buttonStyles({ variant, size, className })} {...props} />;
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & StyleProps) {
  return <Link className={buttonStyles({ variant, size, className })} {...props} />;
}

/**
 * Square icon-only action (edit, delete, copy…). `label` is required: it is the
 * accessible name and the tooltip. `tone="danger"` turns red on hover.
 */
export function IconButton({
  label,
  tone = 'neutral',
  size = 'icon',
  className,
  type = 'button',
  ...props
}: Omit<ComponentProps<'button'>, 'aria-label'> & {
  label: string;
  tone?: 'neutral' | 'danger';
  size?: 'icon' | 'icon-sm';
}) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={buttonStyles({
        variant: 'ghost',
        size,
        className: cn(
          tone === 'danger' && 'hover:bg-primary/12 hover:text-primary-strong',
          className,
        ),
      })}
      {...props}
    />
  );
}
