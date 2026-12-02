import { Route, Routes } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardPage } from '@/pages/DashboardPage';
import { FlashcardsPage } from '@/pages/FlashcardsPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PerformancePage } from '@/pages/PerformancePage';
import { QuizzesPage } from '@/pages/QuizzesPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SourcesPage } from '@/pages/SourcesPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="materiais" element={<SourcesPage />} />
        <Route path="flashcards" element={<FlashcardsPage />} />
        <Route path="simulados" element={<QuizzesPage />} />
        <Route path="desempenho" element={<PerformancePage />} />
        <Route path="historico" element={<HistoryPage />} />
        <Route path="configuracoes" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
