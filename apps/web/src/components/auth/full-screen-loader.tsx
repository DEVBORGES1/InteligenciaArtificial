import { LoaderCircle } from 'lucide-react';
import { BrandMark } from '../layout/brand';

export function FullScreenLoader({ label = 'Carregando' }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4" role="status">
      <BrandMark className="size-10" />
      <LoaderCircle className="size-5 animate-spin text-subtle" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  );
}
