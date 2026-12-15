import type { ReactNode } from 'react';

export interface EntryCardFrameProps {
  children: ReactNode;
}

export const EntryCardFrame = ({ children }: EntryCardFrameProps) => (
  <article className="border-dex-line bg-dex-card text-dex-ink flex flex-col gap-3 rounded-2xl border p-3">
    {children}
  </article>
);
