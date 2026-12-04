import { Link } from 'react-router';
import { cn } from '@/lib/cn';

export function BrandMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('shrink-0', className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#222222" />
      <path
        d="M9 7h7.5a9 9 0 0 1 0 18H9z"
        fill="none"
        stroke="#E53925"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="2.5" fill="#8F1D12" />
    </svg>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      to="/"
      className="flex min-w-0 items-center gap-2.5 rounded-lg"
      aria-label="DOCSENSE AI — início"
    >
      <BrandMark />
      {!compact && (
        <span className="text-sm font-semibold tracking-[-0.01em] whitespace-nowrap">
          DOCSENSE <span className="text-primary">AI</span>
        </span>
      )}
    </Link>
  );
}
