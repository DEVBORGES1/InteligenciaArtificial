import { ClipboardCheck } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

export function QuizzesPage() {
  return (
    <>
      <PageHeader
        title="Simulados"
        description="Teste seu conhecimento com questões baseadas nos seus materiais."
      />
      <EmptyState
        icon={ClipboardCheck}
        title="Nenhum simulado ainda"
        description="Simulados serão gerados a partir das suas fontes (Sprint 7)."
      />
    </>
  );
}
