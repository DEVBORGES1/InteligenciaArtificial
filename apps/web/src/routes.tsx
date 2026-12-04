import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { FullScreenLoader } from './components/auth/full-screen-loader';
import { PublicOnly, RequireAuth } from './components/auth/route-guards';
import { AppLayout } from './components/layout/app-layout';
import { ROUTES } from './components/layout/nav-items';
import {
  LibraryRedirect,
  NotebookFlashcardsRedirect,
  TutorRedirect,
} from './components/layout/redirects';
import { ForgotPasswordPage } from './pages/auth/forgot-password-page';
import { LoginPage } from './pages/auth/login-page';
import { ResetPasswordPage } from './pages/auth/reset-password-page';
import { SignupPage } from './pages/auth/signup-page';
import { DashboardPage } from './pages/dashboard-page';
import { NotFoundPage } from './pages/not-found-page';

/** Route-level code splitting: a page's code is downloaded when it is first opened. */
const page =
  <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) =>
  async () => ({ Component: (await load())[name] });

export const routes: RouteObject[] = [
  {
    Component: PublicOnly,
    children: [
      { path: ROUTES.login, Component: LoginPage },
      { path: ROUTES.signup, Component: SignupPage },
      { path: ROUTES.forgotPassword, Component: ForgotPasswordPage },
    ],
  },
  { path: ROUTES.resetPassword, Component: ResetPasswordPage },
  {
    Component: RequireAuth,
    // Shown while a lazily loaded page opened directly by URL downloads.
    HydrateFallback: FullScreenLoader,
    children: [
      {
        Component: AppLayout,
        children: [
          { path: ROUTES.dashboard, Component: DashboardPage },
          {
            path: ROUTES.library,
            lazy: page(() => import('./pages/library-page'), 'LibraryPage'),
          },
          { path: ROUTES.materials, Component: LibraryRedirect },
          {
            path: ROUTES.notebook,
            lazy: page(() => import('./pages/notebook-page'), 'NotebookPage'),
          },
          { path: ROUTES.tutor, Component: TutorRedirect },
          { path: ROUTES.notebookFlashcards, Component: NotebookFlashcardsRedirect },
          {
            path: ROUTES.summaries,
            lazy: page(() => import('./pages/summaries-page'), 'SummariesPage'),
          },
          {
            path: ROUTES.flashcards,
            lazy: page(() => import('./pages/flashcards-page'), 'FlashcardsPage'),
          },
          { path: ROUTES.quizzes, lazy: page(() => import('./pages/quizzes-page'), 'QuizzesPage') },
          { path: ROUTES.quiz, lazy: page(() => import('./pages/quiz-page'), 'QuizPage') },
          {
            path: ROUTES.performance,
            lazy: page(() => import('./pages/performance-page'), 'PerformancePage'),
          },
          { path: ROUTES.history, lazy: page(() => import('./pages/history-page'), 'HistoryPage') },
          {
            path: ROUTES.settings,
            lazy: page(() => import('./pages/settings-page'), 'SettingsPage'),
          },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
];
