import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

const base =
  'inline-flex shrink-0 items-center justify-center gap-2 font-medium whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 select-none active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0';

const variants: Record<ButtonVariant, string> = {
  primary: 'border border-primary bg-primary text-white hover:bg-primary-hover',
  secondary:
    'border border-border-strong bg-raised text-fg hover:border-border-hover hover:bg-raised-hover',
  ghost: 'border border-transparent text-icon hover:bg-raised-hover hover:text-fg',
  danger:
    'border border-primary/35 bg-primary/8 text-primary-light hover:bg-primary/15 hover:text-primary-light',
  subtle: 'border border-transparent text-muted hover:text-fg',
};

const sizes: Record<ButtonSize, string> = {
  xs: 'h-7 gap-1.5 rounded-lg px-2.5 text-xs [&_svg]:size-3.5',
  sm: 'h-8 gap-1.5 rounded-[9px] px-3 text-[12.5px] [&_svg]:size-3.5',
  md: 'h-9 rounded-(--radius-control) px-3.5 text-[13.5px] [&_svg]:size-4',
  lg: 'h-11 rounded-xl px-4 text-sm [&_svg]:size-4',
  icon: 'size-8 rounded-lg [&_svg]:size-[15px]',
  'icon-sm': 'size-7 rounded-[7px] [&_svg]:size-[13px]',
};

/** Shared by <Button> and link-styled buttons (<ButtonLink>). */
export function buttonStyles({
  variant = 'primary',
  size = 'md',
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string | undefined } = {}) {
  return cn(base, variants[variant], sizes[size], className);
}
