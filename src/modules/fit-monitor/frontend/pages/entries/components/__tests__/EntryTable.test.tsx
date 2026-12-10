import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NEWEST, OLDEST } from '../../../../../shared/__tests__/fixtures.ts';
import { EntryTable } from '../EntryTable.tsx';

describe('EntryTable', () => {
  it('should show a row per entry in the given order, a delete column and the saving rows blocked', () => {
    // When
    render(
      <EntryTable
        entries={[NEWEST, OLDEST]}
        savingDates={['2026-12-01']}
        onSave={vi.fn(() => Promise.resolve())}
        onDelete={vi.fn()}
        onLostSaveFailure={vi.fn()}
      />,
    );

    // Then
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Date',
      'Weight',
      'Change',
      'Note',
      'Delete',
    ]);

    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
      'Tue, Dec 8, 2026',
      'Tue, Dec 1, 2026',
    ]);

    expect(screen.getAllByRole('button', { name: /^Delete the entry of/ })).toHaveLength(2);

    expect(
      screen.getAllByRole('button', { name: /^Weight on/ }).map((cell) => cell.ariaDisabled),
    ).toEqual(['false', 'true']);
  });
});
