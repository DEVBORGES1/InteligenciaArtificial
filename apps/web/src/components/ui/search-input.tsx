import { Search } from 'lucide-react';
import type { ComponentProps, ReactNode, Ref } from 'react';
import { cn } from '@/lib/cn';

export function SearchInput({
  className,
  trailing,
  ref,
  ...props
}: ComponentProps<'input'> & { trailing?: ReactNode; ref?: Ref<HTMLInputElement> }) {
  return (
    <div
      className={cn(
        'flex h-9 items-center gap-2 rounded-(--radius-control) border border-border-input bg-[#161616] px-3 transition-colors focus-within:border-primary-light hover:border-border-hover',
        className,
      )}
    >
      <Search className="size-[15px] shrink-0 text-icon" aria-hidden />
      <input
        ref={ref}
        type="search"
        className="h-full min-w-0 flex-1 bg-transparent text-[13px] text-fg outline-none [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
      {trailing}
    </div>
  );
}
