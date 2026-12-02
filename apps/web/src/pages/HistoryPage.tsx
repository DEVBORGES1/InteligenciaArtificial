import { History } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

export function HistoryPage() {
  return (
    <>
      <PageHeader title="Histórico" description="Suas tentativas e atividades anteriores." />
      <EmptyState
        icon={History}
        title="Histórico vazio"
        description="As tentativas de simulados e sessões de estudo aparecerão aqui."
      />
    </>
  );
}
