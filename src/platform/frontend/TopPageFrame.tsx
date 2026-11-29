import type { ReactNode } from 'react';
import { Footer } from './components/footer/Footer.tsx';
import { APP_VERSION } from './lib/version/index.ts';

interface TopPageFrameProps {
  children: ReactNode;
}

// Unlike PageFrame, the page starts at the top, so a change in its height never moves its header;
// the footer row takes the rest of the screen and keeps the footer at the bottom.
export const TopPageFrame = ({ children }: TopPageFrameProps) => (
  <div className="safe-area flex min-h-dvh flex-col">
    <main className="flex justify-center">{children}</main>
    <div className="flex flex-1 items-end justify-center pt-3">
      <Footer version={APP_VERSION} />
    </div>
  </div>
);
