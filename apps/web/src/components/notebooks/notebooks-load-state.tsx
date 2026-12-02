import { CloudOff, RefreshCw } from 'lucide-react';
import { Button } from '../ui/button';
import { EmptyState } from '../ui/empty-state';
import { Skeleton } from '../ui/skeleton';

export function NotebookGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      role="status"
      aria-label="Carregando cadernos"
    >
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-44 rounded-(--radius-card)" />
      ))}
    </div>
  );
}

export function NotebooksLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <EmptyState
      icon={CloudOff}
      title="Não foi possível carregar seus cadernos"
      description={message}
      action={
        <Button variant="secondary" onClick={onRetry}>
          <RefreshCw /> Tentar novamente
        </Button>
      }
    />
  );
}
