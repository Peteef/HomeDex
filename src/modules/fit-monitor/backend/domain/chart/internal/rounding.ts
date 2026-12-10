import { TENTHS_PER_KG } from '../../entries/index.ts';

const ONE_DECIMAL = 10;

const roundHalfAwayFromZero = (value: number): number =>
  Math.sign(value) * Math.round(Math.abs(value));

export const roundedKg = (tenths: number): number => roundHalfAwayFromZero(tenths) / TENTHS_PER_KG;

export const roundedToOneDecimal = (value: number): number =>
  roundHalfAwayFromZero(value * ONE_DECIMAL) / ONE_DECIMAL;
