import {
  ChartColumn,
  ClipboardCheck,
  History,
  Layers,
  LayoutDashboard,
  Library,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

export const ROUTES = {
  dashboard: '/',
  materials: '/materiais',
  notebook: '/cadernos/:id',
  tutor: '/cadernos/:id/tutor',
  notebookFlashcards: '/cadernos/:id/flashcards',
  flashcards: '/flashcards',
  quizzes: '/simulados',
  quiz: '/simulados/:id',
  performance: '/desempenho',
  history: '/historico',
  settings: '/configuracoes',
  login: '/entrar',
  signup: '/cadastro',
  forgotPassword: '/recuperar-senha',
  resetPassword: '/redefinir-senha',
} as const;

export const notebookPath = (id: string) => `/cadernos/${id}`;
export const quizPath = (id: string) => `/simulados/${id}`;
export const tutorPath = (id: string) => `/cadernos/${id}/tutor`;
export const notebookFlashcardsPath = (id: string) => `/cadernos/${id}/flashcards`;

export const PRIMARY_NAV: NavItem[] = [
  { label: 'Dashboard', to: ROUTES.dashboard, icon: LayoutDashboard },
  { label: 'Meus materiais', to: ROUTES.materials, icon: Library },
  { label: 'Flashcards', to: ROUTES.flashcards, icon: Layers },
  { label: 'Simulados', to: ROUTES.quizzes, icon: ClipboardCheck },
  { label: 'Desempenho', to: ROUTES.performance, icon: ChartColumn },
  { label: 'Histórico', to: ROUTES.history, icon: History },
];

export const SECONDARY_NAV: NavItem[] = [
  { label: 'Configurações', to: ROUTES.settings, icon: Settings },
];
