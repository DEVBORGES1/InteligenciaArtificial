import { Search } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export function SearchInput({ className, ...props }: ComponentProps<'input'>) {
  return (
    <div className={cn('relative', className)}>
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
        aria-hidden
      />
      <input
        type="search"
        className="h-10 w-full rounded-xl border border-border bg-card pr-3 pl-9 text-sm text-fg placeholder:text-subtle transition-colors hover:border-border-strong focus:border-primary-light focus:outline-none"
        {...props}
      />
    </div>
  );
}
