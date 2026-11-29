import type { ReactNode } from 'react';
import { Footer } from '../footer/Footer.tsx';

export interface TopPageFrameProps {
  version: string;
  children: ReactNode;
}

export const TopPageFrame = ({ version, children }: TopPageFrameProps) => (
  <div className="safe-area flex min-h-dvh flex-col">
    <main className="flex justify-center">{children}</main>
    <div className="flex flex-1 items-end justify-center pt-3">
      <Footer version={version} />
    </div>
  </div>
);
