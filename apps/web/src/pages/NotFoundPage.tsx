import { Compass } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={Compass}
      title="Página não encontrada"
      description="O endereço não existe nesta aplicação."
      action={
        <Link to="/" className="text-sm font-semibold text-primary-light hover:underline">
          Voltar ao dashboard
        </Link>
      }
    />
  );
}
