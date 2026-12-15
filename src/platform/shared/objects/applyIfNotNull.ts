export const applyIfNotNull = <T, R>(
  value: NonNullable<T> | null,
  fn: (value: NonNullable<T>) => R,
): R | null => (value === null ? null : fn(value));
