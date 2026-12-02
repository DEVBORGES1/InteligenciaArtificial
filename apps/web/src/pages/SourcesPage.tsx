import { BookOpen } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

export function SourcesPage() {
  return (
    <>
      <PageHeader title="Materiais" description="Fontes dos seus cadernos." />
      <EmptyState
        icon={BookOpen}
        title="Nenhuma fonte ainda"
        description="Adicione PDFs, documentos e links a um caderno. O envio de fontes chega na Sprint 3."
      />
    </>
  );
}
