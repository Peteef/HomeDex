import { Outlet, Route, Routes } from 'react-router';
import { PageFrame } from './components/page-frame/PageFrame.tsx';
import { TopPageFrame } from './components/page-frame/TopPageFrame.tsx';
import { MODULE_PAGES } from './features/modules/index.ts';
import { APP_VERSION } from './lib/version/index.ts';
import { HomePage } from './pages/home/HomePage.tsx';
import { LoginPage } from './pages/login/LoginPage.tsx';
import { NotFoundPage } from './pages/not-found/NotFoundPage.tsx';
import { AppLayout } from './AppLayout.tsx';
import { ModuleBoundary } from './ErrorBoundaries.tsx';
import { RequireAuth } from './RequireAuth.tsx';
import { HOME_PATH, LOGIN_PATH } from './routes.ts';

export const App = () => (
  <Routes>
    <Route element={<AppLayout />}>
      <Route
        element={
          <PageFrame version={APP_VERSION}>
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
          <TopPageFrame version={APP_VERSION}>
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
