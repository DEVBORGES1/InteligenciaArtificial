import type { RouteObject } from 'react-router';
import { PublicOnly, RequireAuth } from './components/auth/route-guards';
import { AppLayout } from './components/layout/app-layout';
import { ROUTES } from './components/layout/nav-items';
import { ForgotPasswordPage } from './pages/auth/forgot-password-page';
import { LoginPage } from './pages/auth/login-page';
import { ResetPasswordPage } from './pages/auth/reset-password-page';
import { SignupPage } from './pages/auth/signup-page';
import { DashboardPage } from './pages/dashboard-page';
import { FlashcardsPage } from './pages/flashcards-page';
import { HistoryPage } from './pages/history-page';
import { MaterialsPage } from './pages/materials-page';
import { NotebookFlashcardsPage } from './pages/notebook-flashcards-page';
import { NotebookPage } from './pages/notebook-page';
import { NotFoundPage } from './pages/not-found-page';
import { PerformancePage } from './pages/performance-page';
import { QuizPage } from './pages/quiz-page';
import { QuizzesPage } from './pages/quizzes-page';
import { SettingsPage } from './pages/settings-page';
import { TutorPage } from './pages/tutor-page';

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
    children: [
      {
        Component: AppLayout,
        children: [
          { path: ROUTES.dashboard, Component: DashboardPage },
          { path: ROUTES.materials, Component: MaterialsPage },
          { path: ROUTES.notebook, Component: NotebookPage },
          { path: ROUTES.tutor, Component: TutorPage },
          { path: ROUTES.notebookFlashcards, Component: NotebookFlashcardsPage },
          { path: ROUTES.flashcards, Component: FlashcardsPage },
          { path: ROUTES.quizzes, Component: QuizzesPage },
          { path: ROUTES.quiz, Component: QuizPage },
          { path: ROUTES.performance, Component: PerformancePage },
          { path: ROUTES.history, Component: HistoryPage },
          { path: ROUTES.settings, Component: SettingsPage },
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
];
