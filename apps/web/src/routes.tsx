import type { RouteObject } from 'react-router';
import { AppLayout } from './components/layout/app-layout';
import { ROUTES } from './components/layout/nav-items';
import { DashboardPage } from './pages/dashboard-page';
import { FlashcardsPage } from './pages/flashcards-page';
import { HistoryPage } from './pages/history-page';
import { MaterialsPage } from './pages/materials-page';
import { NotFoundPage } from './pages/not-found-page';
import { PerformancePage } from './pages/performance-page';
import { QuizzesPage } from './pages/quizzes-page';
import { SettingsPage } from './pages/settings-page';

export const routes: RouteObject[] = [
  {
    Component: AppLayout,
    children: [
      { path: ROUTES.dashboard, Component: DashboardPage },
      { path: ROUTES.materials, Component: MaterialsPage },
      { path: ROUTES.flashcards, Component: FlashcardsPage },
      { path: ROUTES.quizzes, Component: QuizzesPage },
      { path: ROUTES.performance, Component: PerformancePage },
      { path: ROUTES.history, Component: HistoryPage },
      { path: ROUTES.settings, Component: SettingsPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
];
