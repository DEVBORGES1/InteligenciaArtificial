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

/** Section card with a title row (title, optional description and trailing actions). */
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
    <Card className={cn('flex flex-col p-5', className)}>
      <section aria-labelledby={titleId} className="flex flex-1 flex-col">
        <header className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-semibold [&>.badge]:ml-2 [&>.badge]:align-[2px]"
            >
              {title}
            </h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
        <div className="flex flex-1 flex-col">{children}</div>
      </section>
    </Card>
  );
}
