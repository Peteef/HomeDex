import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import type { FakeResponse } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALEX, NEWEST, ROUTES, TODAY } from '../../../../../shared/__tests__/fixtures.ts';
import type { EntriesAnswer } from '../../../../../shared/api.ts';
import { useImportDialog } from '../useImportDialog.ts';

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

const OWN: EntriesAnswer = { today: TODAY, user: ALEX, entries: [NEWEST] };

const csvFile = (text: string): File => new File([text], 'weights.csv', { type: 'text/csv' });

const NEW_ROW = { date: '2026-12-07', weightKg: 112.6, note: null };

const VALID_FILE = csvFile(
  'date,weight,note\n2026-12-07,112.6,\n2026-12-08,112.4,After the run\n2026-12-09,80,',
);

const rowsOfDays = (count: number): string =>
  ['date,weight', ...Array.from({ length: count }, () => '2026-12-01,80')].join('\n');

const deferred = <Value,>() => {
  let resolve: (value: Value) => void = () => undefined;

  const promise = new Promise<Value>((done) => {
    resolve = done;
  });

  return {
    promise,
    resolve,
  };
};

const openDialog = (routes: Parameters<typeof fakeApi>[0] = {}) => {
  const api = fakeApi(routes);
  const { result } = renderHook(() => useImportDialog(), { wrapper });

  act(() => {
    result.current.open();
  });

  return {
    api,
    result,
  };
};

describe('useImportDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be closed at first', () => {
    // When
    const { result } = renderHook(() => useImportDialog(), { wrapper });

    // Then
    expect(result.current.step).toBeNull();
  });

  it('should open on the file field', () => {
    // When
    const { result } = openDialog();

    // Then
    expect(result.current.step).toEqual({ name: 'choose', refusal: null });
    expect(result.current.saving).toBe(false);
    expect(result.current.saveFailed).toBe(false);
  });

  it('should preview a file against your entries', async () => {
    // Given
    const { result } = openDialog();

    // When
    await act(() => result.current.choose(VALID_FILE, OWN));

    // Then
    expect(result.current.step).toEqual({
      name: 'preview',
      reading: {
        rows: [NEW_ROW],
        counts: { added: 1, replaced: 0, unchanged: 1 },
        errors: [{ row: 4, reason: 'futureDate' }],
      },
    });
  });

  it('should refuse a file over 1 MB before reading it', async () => {
    // Given
    const { result } = openDialog();
    const file = csvFile('a'.repeat(1_048_577));
    const read = vi.spyOn(file, 'arrayBuffer');

    // When
    await act(() => result.current.choose(file, OWN));

    // Then
    expect(result.current.step).toEqual({ name: 'choose', refusal: 'tooLarge' });
    expect(read).not.toHaveBeenCalled();
  });

  it('should refuse a file with more than 5000 rows', async () => {
    // Given
    const { result } = openDialog();

    // When
    await act(() => result.current.choose(csvFile(rowsOfDays(5001)), OWN));

    // Then
    expect(result.current.step).toEqual({ name: 'choose', refusal: 'tooManyRows' });
  });

  it('should preview a file with 5000 rows', async () => {
    // Given
    const { result } = openDialog();

    // When
    await act(() => result.current.choose(csvFile(rowsOfDays(5000)), OWN));

    // Then
    expect(result.current.step?.name).toBe('preview');
  });

  it('should refuse a file it cannot read', async () => {
    // Given
    const { result } = openDialog();
    const file = csvFile('date,weight');
    vi.spyOn(file, 'arrayBuffer').mockRejectedValue(new Error('Gone'));

    // When
    await act(() => result.current.choose(file, OWN));

    // Then
    expect(result.current.step).toEqual({ name: 'choose', refusal: 'unreadable' });
  });

  it('should read a file of exactly 1 MB', async () => {
    // Given
    const { result } = openDialog();

    // When
    await act(() => result.current.choose(csvFile('a'.repeat(1_048_576)), OWN));

    // Then
    expect(result.current.step?.name).toBe('preview');
  });

  it('should preview a Windows-1250 file with Polish letters', async () => {
    // Given
    const { result } = openDialog();
    const header = new TextEncoder().encode('date,weight,note\n2026-12-07,112.6,');
    const slaLakaInWindows1250 = [0x9c, 0x6c, 0xb9, 0x20, 0xb3, 0xb9, 0x6b, 0x61];
    const file = new File([header, new Uint8Array(slaLakaInWindows1250)], 'weights.csv');

    // When
    await act(() => result.current.choose(file, OWN));

    // Then
    expect(result.current.step).toMatchObject({
      name: 'preview',
      reading: { rows: [{ date: '2026-12-07', weightKg: 112.6, note: 'ślą łąka' }] },
    });
  });

  it('should refuse a file it cannot decode', async () => {
    // Given
    const { result } = openDialog();

    vi.spyOn(TextDecoder.prototype, 'decode').mockImplementation(() => {
      throw new TypeError('Broken');
    });

    // When
    await act(() => result.current.choose(VALID_FILE, OWN));

    // Then
    expect(result.current.step).toEqual({ name: 'choose', refusal: 'unreadable' });
  });

  it('should stay closed when closed while the file is read', async () => {
    // Given
    const { result } = openDialog();
    const file = csvFile('date,weight');
    const read = deferred<ArrayBuffer>();
    vi.spyOn(file, 'arrayBuffer').mockReturnValue(read.promise);
    const choosing = result.current.choose(file, OWN);

    // When
    act(() => {
      result.current.close();
    });

    read.resolve(new TextEncoder().encode('date,weight').buffer);
    await act(() => choosing);

    // Then
    expect(result.current.step).toBeNull();
  });

  it('should import the rows and show the answer', async () => {
    // Given
    const { api, result } = openDialog({
      [ROUTES.importEntries]: ok({ added: 1, replaced: 0, unchanged: 0 }),
    });

    await act(() => result.current.choose(VALID_FILE, OWN));

    // When
    act(() => {
      result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(result.current.step).toEqual({
        name: 'done',
        answer: { added: 1, replaced: 0, unchanged: 0 },
      });
    });

    expect(api.callsTo(ROUTES.importEntries)[0]?.body).toEqual({ rows: [NEW_ROW] });
  });

  it('should keep the preview and say so when the import fails', async () => {
    // Given
    const { result } = openDialog({ [ROUTES.importEntries]: status(500) });
    await act(() => result.current.choose(VALID_FILE, OWN));

    // When
    act(() => {
      result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(result.current.saveFailed).toBe(true);
    });

    expect(result.current.step?.name).toBe('preview');
  });

  it('should forget a failed import when opened again', async () => {
    // Given
    const { result } = openDialog({ [ROUTES.importEntries]: status(500) });
    await act(() => result.current.choose(VALID_FILE, OWN));

    act(() => {
      result.current.save();
    });

    await waitFor(() => {
      expect(result.current.saveFailed).toBe(true);
    });

    // When
    act(() => {
      result.current.close();
      result.current.open();
    });

    // Then
    await waitFor(() => {
      expect(result.current.saveFailed).toBe(false);
    });

    expect(result.current.step).toEqual({ name: 'choose', refusal: null });
  });

  it('should not import before a file is previewed', () => {
    // Given
    const { api, result } = openDialog();

    // When
    act(() => {
      result.current.save();
    });

    // Then
    expect(api.callsTo(ROUTES.importEntries)).toHaveLength(0);
  });

  it('should close', () => {
    // Given
    const { result } = openDialog();

    // When
    act(() => {
      result.current.close();
    });

    // Then
    expect(result.current.step).toBeNull();
  });

  it('should be saving while the import is sent', async () => {
    // Given
    const answer = deferred<FakeResponse>();
    const { result } = openDialog({ [ROUTES.importEntries]: () => answer.promise });
    await act(() => result.current.choose(VALID_FILE, OWN));

    // When
    act(() => {
      result.current.save();
    });

    // Then
    await waitFor(() => {
      expect(result.current.saving).toBe(true);
    });

    answer.resolve(ok({ added: 1, replaced: 0, unchanged: 0 }));

    await waitFor(() => {
      expect(result.current.saving).toBe(false);
    });
  });

  it('should stay closed when closed while the import is sent', async () => {
    // Given
    const answer = deferred<FakeResponse>();
    const { result } = openDialog({ [ROUTES.importEntries]: () => answer.promise });
    await act(() => result.current.choose(VALID_FILE, OWN));

    act(() => {
      result.current.save();
    });

    // When
    act(() => {
      result.current.close();
    });

    answer.resolve(ok({ added: 1, replaced: 0, unchanged: 0 }));

    // Then
    await waitFor(() => {
      expect(result.current.saving).toBe(false);
    });

    expect(result.current.step).toBeNull();
  });
});
