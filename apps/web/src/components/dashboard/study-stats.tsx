import { FileText, Library, Layers, Target } from 'lucide-react';
import { formatNumber, formatPercent, plural } from '@/lib/format';
import type { StudyStats } from '@/types/domain';
import { StatCard } from '../ui/stat-card';

export function StudyStatsRow({ stats }: { stats: StudyStats }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <StatCard icon={Library} label="Cadernos" value={formatNumber(stats.notebooks)} />
      <StatCard icon={FileText} label="Fontes" value={formatNumber(stats.sources)} />
      <StatCard icon={Layers} label="Flashcards" value={formatNumber(stats.flashcards)} />
      <StatCard
        icon={Target}
        label="Taxa de acerto"
        value={formatPercent(stats.accuracy)}
        hint={
          stats.questionsAnswered === 0
            ? 'Nenhuma questão respondida ainda'
            : `em ${plural(stats.questionsAnswered, 'questão respondida', 'questões respondidas')}`
        }
      />
    </div>
  );
}
