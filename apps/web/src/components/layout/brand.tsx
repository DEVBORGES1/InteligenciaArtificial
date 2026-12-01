import { Link } from 'react-router';

export function BrandMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#1f1f1f" />
      <path
        d="M9 7h7.5a9 9 0 0 1 0 18H9z"
        fill="none"
        stroke="#E04435"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="2.5" fill="#AD1700" />
    </svg>
  );
}

export function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-lg" aria-label="DOCSENSE AI — início">
      <BrandMark />
      <span className="text-[15px] font-bold tracking-tight">
        DOCSENSE <span className="text-primary-light">AI</span>
      </span>
    </Link>
  );
}
