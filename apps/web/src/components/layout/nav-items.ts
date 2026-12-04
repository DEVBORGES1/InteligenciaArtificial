import {
  Bot,
  ChartColumn,
  ClipboardCheck,
  Clock,
  Files,
  History,
  Layers,
  LayoutDashboard,
  NotebookText,
  ScrollText,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export const ROUTES = {
  dashboard: '/',
  library: '/biblioteca',
  /** Old address of the library, kept as a redirect. */
  materials: '/materiais',
  notebook: '/cadernos/:id',
  /** Old tutor page: now part of the study environment (redirect). */
  tutor: '/cadernos/:id/tutor',
  /** Old per-notebook flashcards page (redirect to /flashcards?caderno=). */
  notebookFlashcards: '/cadernos/:id/flashcards',
  summaries: '/resumos',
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

export type LibraryTab = 'cadernos' | 'fontes' | 'recentes';

export const libraryPath = (tab: LibraryTab = 'cadernos', query?: string) => {
  const params = new URLSearchParams();
  if (tab !== 'cadernos') params.set('aba', tab);
  if (query) params.set('q', query);
  const search = params.toString();
  return search ? `${ROUTES.library}?${search}` : ROUTES.library;
};
export const notebookPath = (id: string, conversationId?: string) =>
  conversationId ? `/cadernos/${id}?c=${conversationId}` : `/cadernos/${id}`;
/** The tutor lives inside the study environment of the notebook. */
export const tutorPath = (id: string, conversationId?: string) => notebookPath(id, conversationId);
export const quizPath = (id: string) => `/simulados/${id}`;
export const attemptPath = (quizId: string, attemptId: string) =>
  `/simulados/${quizId}?tentativa=${attemptId}`;
export const flashcardsPath = (notebookId?: string) =>
  notebookId ? `${ROUTES.flashcards}?caderno=${notebookId}` : ROUTES.flashcards;
export const notebookFlashcardsPath = flashcardsPath;
export const summaryPath = (materialId?: string) =>
  materialId ? `${ROUTES.summaries}?m=${materialId}` : ROUTES.summaries;

export type NavCounter = 'notebooks' | 'sources' | 'dueFlashcards';

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Destination; `null` = resolved at runtime (Tutor IA opens the last notebook). */
  to: string | null;
  counter?: NavCounter;
  /** Counter highlighted in red (pending work). */
  hot?: boolean;
  /** Shows the notebook tree under the item. */
  tree?: boolean;
  isActive: (pathname: string, search: URLSearchParams) => boolean;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

const libraryTab = (search: URLSearchParams): LibraryTab => {
  const tab = search.get('aba');
  return tab === 'fontes' || tab === 'recentes' ? tab : 'cadernos';
};

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Visão geral',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        to: ROUTES.dashboard,
        isActive: (path) => path === '/',
      },
    ],
  },
  {
    label: 'Biblioteca',
    items: [
      {
        id: 'notebooks',
        label: 'Meus cadernos',
        icon: NotebookText,
        to: libraryPath('cadernos'),
        counter: 'notebooks',
        tree: true,
        isActive: (path, search) => path === ROUTES.library && libraryTab(search) === 'cadernos',
      },
      {
        id: 'sources',
        label: 'Todas as fontes',
        icon: Files,
        to: libraryPath('fontes'),
        counter: 'sources',
        isActive: (path, search) => path === ROUTES.library && libraryTab(search) === 'fontes',
      },
      {
        id: 'recent',
        label: 'Materiais recentes',
        icon: Clock,
        to: libraryPath('recentes'),
        isActive: (path, search) => path === ROUTES.library && libraryTab(search) === 'recentes',
      },
    ],
  },
  {
    label: 'Aprendizado',
    items: [
      {
        id: 'tutor',
        label: 'Tutor IA',
        icon: Bot,
        to: null,
        isActive: (path) => path.startsWith('/cadernos/'),
      },
      {
        id: 'summaries',
        label: 'Resumos e guias',
        icon: ScrollText,
        to: ROUTES.summaries,
        isActive: (path) => path === ROUTES.summaries,
      },
      {
        id: 'flashcards',
        label: 'Flashcards',
        icon: Layers,
        to: ROUTES.flashcards,
        counter: 'dueFlashcards',
        hot: true,
        isActive: (path) => path === ROUTES.flashcards,
      },
      {
        id: 'quizzes',
        label: 'Simulados',
        icon: ClipboardCheck,
        to: ROUTES.quizzes,
        isActive: (path) => path.startsWith(ROUTES.quizzes),
      },
    ],
  },
  {
    label: 'Acompanhamento',
    items: [
      {
        id: 'performance',
        label: 'Meu desempenho',
        icon: ChartColumn,
        to: ROUTES.performance,
        isActive: (path) => path === ROUTES.performance,
      },
      {
        id: 'history',
        label: 'Histórico',
        icon: History,
        to: ROUTES.history,
        isActive: (path) => path === ROUTES.history,
      },
    ],
  },
  {
    label: 'Sistema',
    items: [
      {
        id: 'settings',
        label: 'Configurações',
        icon: Settings,
        to: ROUTES.settings,
        isActive: (path) => path === ROUTES.settings,
      },
    ],
  },
];

/** Breadcrumb trail of a page: section, then page (the last item is the current page). */
export interface Crumb {
  label: string;
  to?: string;
}

export function crumbsFor(
  pathname: string,
  search: URLSearchParams,
  titles: { notebook?: string | null; page?: string | null },
): Crumb[] {
  if (pathname === '/') return [{ label: 'Visão geral' }, { label: 'Dashboard' }];
  if (pathname === ROUTES.library) {
    const tab = libraryTab(search);
    const label =
      tab === 'fontes'
        ? 'Todas as fontes'
        : tab === 'recentes'
          ? 'Materiais recentes'
          : 'Meus cadernos';
    return [{ label: 'Biblioteca' }, { label }];
  }
  if (pathname.startsWith('/cadernos/')) {
    return [
      { label: 'Meus cadernos', to: libraryPath('cadernos') },
      { label: titles.notebook ?? 'Caderno' },
    ];
  }
  if (pathname === ROUTES.summaries)
    return [{ label: 'Aprendizado' }, { label: 'Resumos e guias' }];
  if (pathname === ROUTES.flashcards) return [{ label: 'Aprendizado' }, { label: 'Flashcards' }];
  if (pathname === ROUTES.quizzes) return [{ label: 'Aprendizado' }, { label: 'Simulados' }];
  if (pathname.startsWith(`${ROUTES.quizzes}/`)) {
    return [{ label: 'Simulados', to: ROUTES.quizzes }, { label: titles.page ?? 'Simulado' }];
  }
  if (pathname === ROUTES.performance)
    return [{ label: 'Acompanhamento' }, { label: 'Meu desempenho' }];
  if (pathname === ROUTES.history) return [{ label: 'Acompanhamento' }, { label: 'Histórico' }];
  if (pathname === ROUTES.settings) return [{ label: 'Sistema' }, { label: 'Configurações' }];
  return [{ label: 'Página não encontrada' }];
}

const LAST_NOTEBOOK_KEY = 'docsense:last-notebook';

/** Remembers the notebook last opened in the study environment (for "Tutor IA"). */
export function rememberNotebook(id: string) {
  try {
    localStorage.setItem(LAST_NOTEBOOK_KEY, id);
  } catch {
    // Storage unavailable (private mode): the most recent notebook is used instead.
  }
}

export function lastNotebookId(): string | null {
  try {
    return localStorage.getItem(LAST_NOTEBOOK_KEY);
  } catch {
    return null;
  }
}
