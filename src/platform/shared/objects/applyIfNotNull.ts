export const applyIfNotNull = <T, R>(value: T | null, fn: (value: T) => R): R | null =>
  value === null ? null : fn(value);
