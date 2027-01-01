import { Navigate, Route, Routes } from 'react-router';
import { ModuleLayout } from './ModuleLayout.tsx';
import { ChartPage } from './pages/chart/ChartPage.tsx';
import { EntriesPage } from './pages/entries/EntriesPage.tsx';
import { VIEW_PATHS } from './views.ts';

const FitMonitor = () => (
  <Routes>
    <Route element={<ModuleLayout />}>
      <Route index element={<ChartPage />} />
      <Route path="entries" element={<EntriesPage />} />
    </Route>
    <Route path="*" element={<Navigate to={VIEW_PATHS.chart} replace />} />
  </Routes>
);

export default FitMonitor;
