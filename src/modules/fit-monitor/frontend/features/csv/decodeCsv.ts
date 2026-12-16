const UTF8 = new TextDecoder('utf-8', { fatal: true });
const POLISH_WINDOWS = new TextDecoder('windows-1250');

export const decodeCsv = (bytes: ArrayBuffer): string => {
  try {
    return UTF8.decode(bytes);
  } catch {
    // Excel on a Polish Windows saves "CSV" in Windows-1250, which strict UTF-8 refuses. Valid
    // UTF-8 never gets here.
    return POLISH_WINDOWS.decode(bytes);
  }
};
