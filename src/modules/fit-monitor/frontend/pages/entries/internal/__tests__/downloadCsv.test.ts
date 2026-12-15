import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadCsv } from '../downloadCsv.ts';

const BLOB_URL = 'blob:http://localhost/csv';

const stubBlobUrls = () => {
  const createObjectURL = vi.fn<(blob: Blob) => string>().mockReturnValue(BLOB_URL);
  const revokeObjectURL = vi.fn<(url: string) => void>();
  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });

  return {
    createObjectURL,
    revokeObjectURL,
  };
};

describe('downloadCsv', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should download the text as a UTF-8 CSV file under the given name', async () => {
    // Given
    const { createObjectURL } = stubBlobUrls();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue();

    // When
    downloadCsv('fit-monitor-Alex-2026-12-08.csv', 'date,weight,note');

    // Then
    const [link] = click.mock.contexts as HTMLAnchorElement[];
    expect(link?.download).toBe('fit-monitor-Alex-2026-12-08.csv');
    expect(link?.href).toBe(BLOB_URL);

    const [blob] = createObjectURL.mock.calls[0] ?? [];
    expect(blob?.type).toBe('text/csv;charset=utf-8');
    expect(await blob?.text()).toBe('date,weight,note');
  });

  it('should free the file URL after the click', () => {
    // Given
    const { revokeObjectURL } = stubBlobUrls();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue();

    // When
    downloadCsv('fit-monitor-Alex-2026-12-08.csv', 'date,weight,note');

    // Then
    expect(revokeObjectURL).toHaveBeenCalledWith(BLOB_URL);

    expect(revokeObjectURL.mock.invocationCallOrder[0]).toBeGreaterThan(
      click.mock.invocationCallOrder[0] ?? Infinity,
    );
  });
});
