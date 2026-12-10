import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EntryTableHead } from '../EntryTableHead.tsx';

describe('EntryTableHead', () => {
  it('should name the columns and add the given ones at the end', () => {
    // When
    render(
      <table>
        <EntryTableHead>
          <th>Extra</th>
        </EntryTableHead>
      </table>,
    );

    // Then
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Date',
      'Weight',
      'Change',
      'Note',
      'Extra',
    ]);
  });
});
