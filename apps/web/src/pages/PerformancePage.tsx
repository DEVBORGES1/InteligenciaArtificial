import { BarChart3 } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

export function PerformancePage() {
  return (
    <>
      <PageHeader
        title="Desempenho"
        description="Métricas calculadas a partir das suas tentativas reais."
      />
      <EmptyState
        icon={BarChart3}
        title="Sem dados de desempenho"
        description="Responda simulados para ver taxa de acerto e assuntos a reforçar (Sprint 8)."
      />
    </>
  );
}
