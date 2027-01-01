import { useOutletContext } from 'react-router';
import type { AddWeightContext } from './types.ts';

export const useOpenAddWeight = (): (() => void) =>
  useOutletContext<AddWeightContext>().openAddWeight;
