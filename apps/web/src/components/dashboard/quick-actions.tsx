import { ArrowRight, Bot, ClipboardCheck, Layers, ScrollText, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { ROUTES } from '../layout/nav-items';

interface QuickAction {
  title: string;
  description: string;
  to: string;
  icon: LucideIcon;
}

const ACTIONS: QuickAction[] = [
  {
    title: 'Tutor IA',
    description: 'Converse com seus materiais em chat livre ou modo professor.',
    to: ROUTES.materials,
    icon: Bot,
  },
  {
    title: 'Resumos e guias',
    description: 'Gere resumos, guias de estudo e revisões a partir das fontes.',
    to: ROUTES.materials,
    icon: ScrollText,
  },
  {
    title: 'Flashcards',
    description: 'Revise conceitos com cartões de frente e verso.',
    to: ROUTES.flashcards,
    icon: Layers,
  },
  {
    title: 'Simulados',
    description: 'Teste seu conhecimento com questões corrigidas automaticamente.',
    to: ROUTES.quizzes,
    icon: ClipboardCheck,
  },
];

export function QuickActions() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {ACTIONS.map(({ title, description, to, icon: Icon }) => (
        <Link
          key={title}
          to={to}
          className="group flex flex-col gap-3 rounded-(--radius-card) border border-border bg-card p-5 transition-colors hover:border-primary/50 hover:bg-card-hover"
        >
          <span className="flex items-center justify-between">
            <span
              className="flex size-10 items-center justify-center rounded-xl bg-primary-subtle text-primary-light"
              aria-hidden
            >
              <Icon className="size-5" />
            </span>
            <ArrowRight
              className="size-4 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-primary-light"
              aria-hidden
            />
          </span>
          <span>
            <span className="block font-semibold">{title}</span>
            <span className="mt-1 block text-sm text-muted">{description}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
