import type { ReactNode } from 'react';

export interface StatRowProps {
  label: string;
  children: ReactNode;
}

export const StatRow = ({ label, children }: StatRowProps) => (
  <div className="flex items-baseline justify-between gap-3">
    <dt className="text-dex-ink-muted">{label}</dt>
    <dd className="text-right font-bold tabular-nums">{children}</dd>
  </div>
);
