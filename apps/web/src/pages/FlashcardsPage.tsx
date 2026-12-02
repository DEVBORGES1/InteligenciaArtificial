import { Layers } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

export function FlashcardsPage() {
  return (
    <>
      <PageHeader
        title="Flashcards"
        description="Revise com cartões gerados a partir das suas fontes."
      />
      <EmptyState
        icon={Layers}
        title="Nenhum flashcard ainda"
        description="Flashcards serão gerados a partir das fontes de um caderno (Sprint 6)."
      />
    </>
  );
}
