import { act, fireEvent, render, screen, within } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import type { EntriesCsvReading } from '../../../../features/csv/index.ts';
import { ImportPreview } from '../ImportPreview.tsx';
import type { ImportPreviewProps } from '../ImportPreview.tsx';

const ROW = { date: '2026-12-01', weightKg: 112.8, note: null };

const READING: EntriesCsvReading = {
  rows: [ROW],
  counts: { added: 210, replaced: 3, unchanged: 5 },
  errors: [
    { row: 14, reason: 'outOfRange' },
    { row: 20, reason: 'futureDate' },
  ],
};

const renderPreview = (props: Partial<ImportPreviewProps> = {}) => {
  const onImport = vi.fn();

  render(
    <ImportPreview
      reading={READING}
      saving={false}
      saveFailed={false}
      onImport={onImport}
      {...props}
    />,
  );

  return { onImport };
};

const errorRows = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((item) => item.textContent);

describe('ImportPreview', () => {
  it('should count new, replacing, unchanged and wrong rows', () => {
    // When
    renderPreview();

    // Then
    expect(screen.getByRole('status')).toHaveTextContent(
      '210 new, 3 replace existing entries, 5 unchanged, 2 rows have errors',
    );
  });

  it('should leave out the counts of zero', () => {
    // When
    renderPreview({
      reading: { ...READING, counts: { added: 1, replaced: 0, unchanged: 0 }, errors: [] },
    });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent(/^1 new$/);
  });

  it('should use the singular for one replacing row and one wrong row', () => {
    // When
    renderPreview({
      reading: {
        ...READING,
        counts: { added: 0, replaced: 1, unchanged: 0 },
        errors: [{ row: 2, reason: 'badDate' }],
      },
    });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent(
      '1 replaces an existing entry, 1 row has an error',
    );
  });

  it('should say the file has no rows when nothing was read', () => {
    // When
    renderPreview({
      reading: { rows: [], counts: { added: 0, replaced: 0, unchanged: 0 }, errors: [] },
    });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('The file has no rows.');
  });

  it('should name each error with its row', () => {
    // When
    renderPreview();

    // Then
    expect(errorRows()).toEqual([
      'Row 14: the weight is out of range (20 to 300 kg)',
      'Row 20: the date is after today',
    ]);
  });

  it('should list only the first ten errors', () => {
    // Given
    const errors: EntriesCsvReading['errors'] = Array.from({ length: 12 }, (_, index) => ({
      row: index + 2,
      reason: 'badWeight',
    }));

    // When
    renderPreview({ reading: { ...READING, errors } });

    // Then
    expect(errorRows()).toHaveLength(10);
    expect(errorRows().at(-1)).toBe('Row 11: the weight is not a number such as 72.5');
    expect(screen.getByRole('status')).toHaveTextContent('12 rows have errors');
  });

  it('should explain a row that is not valid CSV', () => {
    // When
    renderPreview({ reading: { ...READING, errors: [{ row: 7, reason: 'badRow' }] } });

    // Then
    expect(errorRows()).toEqual(['Row 7: the row has extra cells or a broken quote']);
  });

  it('should list no errors when there are none', () => {
    // When
    renderPreview({ reading: { ...READING, errors: [] } });

    // Then
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('should import when Import is pressed', () => {
    // Given
    const { onImport } = renderPreview();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Import' }));

    // Then
    expect(onImport).toHaveBeenCalledOnce();
  });

  it('should say there is nothing to import when no row would change', () => {
    // When
    renderPreview({ reading: { ...READING, rows: [] } });

    // Then
    expect(screen.queryByRole('button', { name: 'Import' })).not.toBeInTheDocument();
    expect(screen.getByText('Nothing to import.')).toBeInTheDocument();
  });

  it('should block Import while the import is saving', () => {
    // When
    renderPreview({ saving: true });

    // Then
    expect(screen.getByRole('button', { name: 'Importing…' })).toBeDisabled();
  });

  it('should ask to try again when the import failed', () => {
    // When
    renderPreview({ saveFailed: true });

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't import. Try again.");
    expect(screen.getByRole('button', { name: 'Import' })).toBeEnabled();
  });

  it('should show the preview in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderPreview();

    // Then
    expect(screen.getByRole('status')).toHaveTextContent(
      '210 nowych wpisów, 3 zastąpią istniejące wpisy, 5 bez zmian, 2 wiersze z błędami',
    );

    expect(errorRows()).toEqual([
      'Wiersz 14: waga jest poza zakresem 20–300 kg',
      'Wiersz 20: data jest późniejsza niż dzisiaj',
    ]);

    expect(screen.getByRole('button', { name: 'Importuj' })).toBeInTheDocument();
  });

  it('should use the Polish singular for counts of one', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderPreview({
      reading: {
        rows: [ROW],
        counts: { added: 1, replaced: 1, unchanged: 1 },
        errors: [{ row: 5, reason: 'badRow' }],
      },
    });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent(
      '1 nowy wpis, 1 zastąpi istniejący wpis, 1 bez zmian, 1 wiersz z błędem',
    );

    expect(errorRows()).toEqual(['Wiersz 5: wiersz ma nadmiarowe komórki lub błędny cudzysłów']);
  });
});
