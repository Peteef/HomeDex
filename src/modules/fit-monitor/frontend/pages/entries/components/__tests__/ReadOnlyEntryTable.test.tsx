import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OLDEST, ROBIN_ENTRY } from '../../../../../shared/__tests__/fixtures.ts';
import { ReadOnlyEntryTable } from '../ReadOnlyEntryTable.tsx';

describe('ReadOnlyEntryTable', () => {
  it('should show a row per entry without a delete column or buttons', () => {
    // When
    render(<ReadOnlyEntryTable entries={[ROBIN_ENTRY, OLDEST]} />);

    // Then
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Date',
      'Weight',
      'Change',
      'Note',
    ]);

    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual([
      'Sat, Dec 5, 2026',
      'Tue, Dec 1, 2026',
    ]);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
