import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NEWEST } from '../../../../../shared/__tests__/fixtures.ts';
import { EntryTableRow } from '../EntryTableRow.tsx';

const renderRow = (saving = false) => {
  const handlers = {
    onSave: vi.fn(() => Promise.resolve()),
    onDelete: vi.fn(),
    onLostSaveFailure: vi.fn(),
  };

  render(
    <table>
      <tbody>
        <EntryTableRow entry={NEWEST} saving={saving} {...handlers} />
      </tbody>
    </table>,
  );

  return handlers;
};

const editCell = (button: string, input: string, value: string) => {
  fireEvent.click(screen.getByRole('button', { name: button }));
  const field = screen.getByRole('textbox', { name: input });
  fireEvent.change(field, { target: { value } });
  fireEvent.keyDown(field, { key: 'Enter' });
};

describe('EntryTableRow', () => {
  it('should show the date, the weight, the change, the note and the delete button', () => {
    // When
    renderRow();

    // Then
    const row = screen.getByRole('row', { name: /Tue, Dec 8, 2026/ });
    expect(within(row).getByRole('rowheader')).toHaveTextContent('Tue, Dec 8, 2026');

    expect(
      within(row).getByRole('button', { name: 'Weight on Tue, Dec 8, 2026: 112.4 kg' }),
    ).toBeInTheDocument();

    expect(within(row).getByText('−0.4 kg').style.color).toBe(
      'color-mix(in oklab, var(--color-dex-green-text) 40%, var(--color-dex-ink-muted))',
    );

    expect(
      within(row).getByRole('button', { name: 'Note on Tue, Dec 8, 2026: After the run' }),
    ).toBeInTheDocument();

    expect(
      within(row).getByRole('button', { name: 'Delete the entry of Tue, Dec 8, 2026' }),
    ).toBeInTheDocument();
  });

  it('should save a new weight with the note of the entry', () => {
    // Given
    const { onSave } = renderRow();

    // When
    editCell('Weight on Tue, Dec 8, 2026: 112.4 kg', 'Weight on Tue, Dec 8, 2026', '112');

    // Then
    expect(onSave).toHaveBeenCalledWith({
      date: '2026-12-08',
      weightKg: 112,
      note: 'After the run',
    });
  });

  it('should save a new note with the weight of the entry', () => {
    // Given
    const { onSave } = renderRow();

    // When
    editCell('Note on Tue, Dec 8, 2026: After the run', 'Note on Tue, Dec 8, 2026', 'Gym');

    // Then
    expect(onSave).toHaveBeenCalledWith({ date: '2026-12-08', weightKg: 112.4, note: 'Gym' });
  });

  it('should delete the entry', () => {
    // Given
    const { onDelete } = renderRow();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Delete the entry of Tue, Dec 8, 2026' }));

    // Then
    expect(onDelete).toHaveBeenCalledWith(NEWEST);
  });

  it('should block both cells while a save for the entry runs', () => {
    // When
    renderRow(true);

    // Then
    expect(
      screen.getByRole('button', { name: 'Weight on Tue, Dec 8, 2026: 112.4 kg' }),
    ).toHaveAttribute('aria-disabled', 'true');

    expect(
      screen.getByRole('button', { name: 'Note on Tue, Dec 8, 2026: After the run' }),
    ).toHaveAttribute('aria-disabled', 'true');
  });
});
