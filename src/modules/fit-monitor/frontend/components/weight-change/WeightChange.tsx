import type { ReactNode } from 'react';
import { changeColour } from './changeColour.ts';

export interface WeightChangeProps {
  changeKg: number | null;
  children: ReactNode;
}

export const WeightChange = ({ changeKg, children }: WeightChangeProps) => (
  <span className="tabular-nums" style={{ color: changeColour(changeKg) }}>
    {children}
  </span>
);
