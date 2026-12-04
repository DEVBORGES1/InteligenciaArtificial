import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden
      className={cn(
        'animate-shimmer rounded-lg bg-[linear-gradient(90deg,#1a1a1a_0%,#232323_50%,#1a1a1a_100%)] bg-size-[200%_100%]',
        className,
      )}
      {...props}
    />
  );
}

/** Generic page placeholder used while a route chunk or data is loading. */
export function PageSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Carregando">
      <div className="space-y-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-7 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-(--radius-card)" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-(--radius-card)" />
    </div>
  );
}
