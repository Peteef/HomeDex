const UTF8 = new TextDecoder('utf-8', { fatal: true });
const POLISH_WINDOWS = new TextDecoder('windows-1250');

export const decodeCsv = (bytes: ArrayBuffer): string => {
  try {
    return UTF8.decode(bytes);
  } catch {
    return POLISH_WINDOWS.decode(bytes);
  }
};
