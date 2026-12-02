import { History } from 'lucide-react';
import { ActivityList } from '@/components/dashboard/activity-list';
import { DemoBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { useWorkspaceData } from '@/hooks/use-workspace-data';

export function HistoryPage() {
  const workspace = useWorkspaceData();

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            Histórico {workspace.isDemo && <DemoBadge />}
          </span>
        }
        description="Tudo o que você fez nos seus cadernos, do mais recente ao mais antigo."
      />

      {workspace.activities.length === 0 ? (
        <EmptyState
          icon={History}
          title="Nenhuma atividade registrada"
          description="Uploads, conversas com o tutor, resumos, flashcards e simulados aparecerão aqui."
        />
      ) : (
        <Card className="p-3">
          <ActivityList items={workspace.activities} />
        </Card>
      )}
    </div>
  );
}
