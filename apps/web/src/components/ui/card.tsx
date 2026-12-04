import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('rounded-(--radius-card) border border-border bg-card', className)}
      {...props}
    />
  );
}

/** Section panel with a title row (title, optional hint and trailing action). */
export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
  titleId,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  titleId?: string;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'flex min-w-0 flex-col rounded-(--radius-card) border border-[#262626] bg-inset p-[18px]',
        className,
      )}
    >
      <header className="mb-3.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2
          id={titleId}
          className="text-[14.5px] font-semibold tracking-[-0.01em] [&>.badge]:ml-2 [&>.badge]:align-[2px]"
        >
          {title}
        </h2>
        {description && <p className="text-xs text-subtle">{description}</p>}
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
}

/** Text-only link-like action placed in section headers ("Ver todos →"). */
export function SectionLink({ className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex items-center gap-1 text-[12.5px] text-[#a1a1a1] transition-colors hover:text-fg [&_svg]:size-[13px]',
        className,
      )}
      {...props}
    />
  );
}
