import { Suspense } from 'react';
import type { ReactNode } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { LoadingStatus } from './components/loading-status/LoadingStatus.tsx';
import { PageFrame } from './components/page-frame/PageFrame.tsx';
import { Panel } from './components/panel/Panel.tsx';
import { APP_VERSION } from './lib/version/index.ts';
import { CrashedPage } from './pages/crashed/CrashedPage.tsx';

interface BoundaryProps {
  children: ReactNode;
}

const reload = (): void => {
  window.location.reload();
};

// A module's page: its code is loaded lazily, so both a failed download and a crash land here,
// and the rest of the app keeps working.
export const ModuleBoundary = ({ children }: BoundaryProps) => (
  <ErrorBoundary fallback={<CrashedPage scope="module" onReload={reload} />}>
    <Suspense
      fallback={
        <Panel>
          <LoadingStatus />
        </Panel>
      }
    >
      {children}
    </Suspense>
  </ErrorBoundary>
);

// The last resort around the whole app. It sits outside the layout, so it brings its own frame.
export const AppBoundary = ({ children }: BoundaryProps) => (
  <ErrorBoundary
    fallback={
      <PageFrame version={APP_VERSION}>
        <CrashedPage scope="app" onReload={reload} />
      </PageFrame>
    }
  >
    {children}
  </ErrorBoundary>
);
