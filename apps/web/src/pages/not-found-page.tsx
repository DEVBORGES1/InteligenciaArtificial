import { Compass } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={Compass}
      titleAs="h1"
      title="Página não encontrada"
      description="O endereço acessado não existe ou foi movido."
      action={<ButtonLink to="/">Voltar ao dashboard</ButtonLink>}
    />
  );
}
