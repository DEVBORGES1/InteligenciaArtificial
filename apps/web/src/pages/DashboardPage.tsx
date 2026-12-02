import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DemoBadge } from '@/components/ui/DemoBadge';
import { useToast } from '@/components/ui/Toast';
import { demoNotebooks, demoStats } from '@/lib/demo-data';

export function DashboardPage() {
  const { notify } = useToast();

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Seus cadernos e sua atividade recente."
        actions={
          <Button onClick={() => notify('Criar caderno estará disponível com a conta (Sprint 2).')}>
            <Plus className="size-4" aria-hidden />
            Novo caderno
          </Button>
        }
      />
      <div className="mb-6">
        <DemoBadge />
      </div>

      <section aria-label="Resumo" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {demoStats.map((stat) => (
          <Card key={stat.label}>
            <p className="text-sm text-muted">{stat.label}</p>
            <p className="mt-1 text-3xl font-bold">{stat.value}</p>
          </Card>
        ))}
      </section>

      <section aria-label="Cadernos recentes" className="mt-10">
        <h2 className="mb-4 text-lg font-semibold">Cadernos recentes</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {demoNotebooks.map((notebook) => (
            <li key={notebook.id}>
              <Link to="/materiais" className="block focus-visible:outline-none">
                <Card className="h-full transition-colors hover:border-primary-light">
                  <h3 className="font-semibold">{notebook.title}</h3>
                  <p className="mt-1 text-sm text-muted">{notebook.sources} fontes</p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
