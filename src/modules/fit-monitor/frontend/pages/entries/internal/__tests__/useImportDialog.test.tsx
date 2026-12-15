import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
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

const openDialog = (routes: Parameters<typeof fakeApi>[0] = {}) => {
  const api = fakeApi(routes);
  const { result } = renderHook(() => useImportDialog(OWN), { wrapper });

  act(() => {
    result.current.open();
  });

  return {
    api,
    result,
  };
};

describe('useImportDialog', () => {
  it('should be closed at first', () => {
    // When
    const { result } = renderHook(() => useImportDialog(OWN), { wrapper });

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
    await act(() => result.current.choose(VALID_FILE));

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
    const read = vi.spyOn(file, 'text');

    // When
    await act(() => result.current.choose(file));

    // Then
    expect(result.current.step).toEqual({ name: 'choose', refusal: 'tooLarge' });
    expect(read).not.toHaveBeenCalled();
  });

  it('should refuse a file with more than 5000 rows', async () => {
    // Given
    const { result } = openDialog();

    // When
    await act(() => result.current.choose(csvFile(rowsOfDays(5001))));

    // Then
    expect(result.current.step).toEqual({ name: 'choose', refusal: 'tooManyRows' });
  });

  it('should preview a file with 5000 rows', async () => {
    // Given
    const { result } = openDialog();

    // When
    await act(() => result.current.choose(csvFile(rowsOfDays(5000))));

    // Then
    expect(result.current.step?.name).toBe('preview');
  });

  it('should refuse a file it cannot read', async () => {
    // Given
    const { result } = openDialog();
    const file = csvFile('date,weight');
    vi.spyOn(file, 'text').mockRejectedValue(new Error('Gone'));

    // When
    await act(() => result.current.choose(file));

    // Then
    expect(result.current.step).toEqual({ name: 'choose', refusal: 'unreadable' });
  });

  it('should stay on the file field when your entries are not there', async () => {
    // Given
    fakeApi({});
    const { result } = renderHook(() => useImportDialog(undefined), { wrapper });

    act(() => {
      result.current.open();
    });

    // When
    await act(() => result.current.choose(VALID_FILE));

    // Then
    expect(result.current.step).toEqual({ name: 'choose', refusal: null });
  });

  it('should import the rows and show the answer', async () => {
    // Given
    const { api, result } = openDialog({
      [ROUTES.importEntries]: ok({ added: 1, replaced: 0, unchanged: 0 }),
    });

    await act(() => result.current.choose(VALID_FILE));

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
    await act(() => result.current.choose(VALID_FILE));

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
    await act(() => result.current.choose(VALID_FILE));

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
});
