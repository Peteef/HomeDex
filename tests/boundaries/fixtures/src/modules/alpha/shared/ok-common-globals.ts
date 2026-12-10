export const copy = <T>(value: T): T => structuredClone(value);
export const load = (url: string): Promise<Response> => fetch(url);
