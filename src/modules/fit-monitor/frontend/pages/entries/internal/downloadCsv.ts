const CSV_MEDIA_TYPE = 'text/csv;charset=utf-8';
const BYTE_ORDER_MARK_FOR_EXCEL = '\uFEFF';
// Safari can cancel the download when the URL is revoked in the same task as the click.
const REVOKE_DELAY_MS = 40_000;

export const downloadCsv = (fileName: string, csv: string): void => {
  const file = new Blob([BYTE_ORDER_MARK_FOR_EXCEL, csv], { type: CSV_MEDIA_TYPE });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, REVOKE_DELAY_MS);
};
