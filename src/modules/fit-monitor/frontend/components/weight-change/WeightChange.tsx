import { changeColour } from './changeColour.ts';

export interface WeightChangeProps {
  changeKg: number | null;
  text: string;
}

export const WeightChange = ({ changeKg, text }: WeightChangeProps) => (
  <span style={{ color: changeColour(changeKg) }}>{text}</span>
);
