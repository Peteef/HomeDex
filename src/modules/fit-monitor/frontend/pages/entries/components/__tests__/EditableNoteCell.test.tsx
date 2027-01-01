import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NEWEST, OLDEST } from '../../../../../shared/__tests__/fixtures.ts';
import type { Entry } from '../../../../../shared/api.ts';
import { EditableNoteCell } from '../EditableNoteCell.tsx';

const renderCell = (
  entry: Entry,
  onSave: (note: string | null) => Promise<void> = vi.fn(() => Promise.resolve()),
) => {
  render(
    <table>
      <tbody>
        <tr>
          <EditableNoteCell
            entry={entry}
            blocked={false}
            onSave={onSave}
            onLostSaveFailure={vi.fn()}
          />
        </tr>
      </tbody>
    </table>,
  );

  return onSave;
};

describe('EditableNoteCell', () => {
  it('should show the note in a button named with the date', () => {
    // When
    renderCell(NEWEST);

    // Then
    expect(
      screen.getByRole('button', { name: 'Note on Tue, Dec 8, 2026: After the run' }),
    ).toBeInTheDocument();
  });

  it('should show an empty button when there is no note', () => {
    // When
    renderCell(OLDEST);

    // Then
    expect(screen.getByRole('button', { name: 'Note on Tue, Dec 1, 2026:' })).toBeInTheDocument();
  });

  it('should save the trimmed note', () => {
    // Given
    const onSave = renderCell(OLDEST);
    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox', { name: 'Note on Tue, Dec 1, 2026' });

    // When
    fireEvent.change(input, { target: { value: '  Rest day ' } });
    fireEvent.blur(input);

    // Then
    expect(onSave).toHaveBeenCalledWith('Rest day');
  });

  it('should save an emptied note as no note', () => {
    // Given
    const onSave = renderCell(NEWEST);
    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox', { name: 'Note on Tue, Dec 8, 2026' });

    // When
    fireEvent.change(input, { target: { value: '' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    // Then
    expect(onSave).toHaveBeenCalledWith(null);
  });

  it('should keep a note that is too long with its error', () => {
    // Given
    const onSave = renderCell(NEWEST);
    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox', { name: 'Note on Tue, Dec 8, 2026' });

    // When
    fireEvent.change(input, { target: { value: 'a'.repeat(201) } });
    fireEvent.keyDown(input, { key: 'Enter' });

    // Then
    expect(onSave).not.toHaveBeenCalled();
    expect(input).toHaveAccessibleDescription('Use at most 200 characters.');
  });

  it('should keep the note with the failure when the save fails', async () => {
    // Given
    renderCell(NEWEST, () => Promise.reject(new Error('fake')));
    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox', { name: 'Note on Tue, Dec 8, 2026' });
    fireEvent.change(input, { target: { value: 'Gym' } });

    // When
    fireEvent.keyDown(input, { key: 'Enter' });

    // Then
    await waitFor(() => {
      expect(input).toHaveAccessibleDescription("Couldn't save the entry. Try again.");
    });

    expect(input).toHaveValue('Gym');
  });
});
