import { Outlet, Route, Routes } from 'react-router';
import { MODULE_PAGES } from './features/modules/index.ts';
import { HomePage } from './pages/home/HomePage.tsx';
import { LoginPage } from './pages/login/LoginPage.tsx';
import { NotFoundPage } from './pages/not-found/NotFoundPage.tsx';
import { AppLayout } from './AppLayout.tsx';
import { ModuleBoundary } from './ErrorBoundaries.tsx';
import { PageFrame } from './PageFrame.tsx';
import { RequireAuth } from './RequireAuth.tsx';
import { HOME_PATH, LOGIN_PATH } from './routes.ts';
import { TopPageFrame } from './TopPageFrame.tsx';

export const App = () => (
  <Routes>
    <Route element={<AppLayout />}>
      <Route
        element={
          <PageFrame>
            <Outlet />
          </PageFrame>
        }
      >
        <Route path={LOGIN_PATH} element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route path={HOME_PATH} element={<HomePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
      <Route
        element={
          <TopPageFrame>
            <Outlet />
          </TopPageFrame>
        }
      >
        <Route element={<RequireAuth />}>
          {MODULE_PAGES.map(({ id, route, Page }) => (
            <Route
              key={id}
              path={`${route}/*`}
              element={
                <ModuleBoundary>
                  <Page />
                </ModuleBoundary>
              }
            />
          ))}
        </Route>
      </Route>
    </Route>
  </Routes>
);
