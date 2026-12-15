import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OLDEST, ROBIN_ENTRY } from '../../../../../shared/__tests__/fixtures.ts';
import type { Entry } from '../../../../../shared/api.ts';
import { ReadOnlyEntryTableRow } from '../ReadOnlyEntryTableRow.tsx';

const renderRow = (entry: Entry) =>
  render(
    <table>
      <tbody>
        <ReadOnlyEntryTableRow entry={entry} />
      </tbody>
    </table>,
  );

describe('ReadOnlyEntryTableRow', () => {
  it('should show the date, the weight, the change and the note without controls', () => {
    // When
    renderRow({ ...ROBIN_ENTRY, changeKg: 0.8 });

    // Then
    const row = screen.getByRole('row');
    expect(within(row).getByRole('rowheader')).toHaveTextContent('Sat, Dec 5, 2026');

    expect(
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['64.2 kg', '+0.8 kg', 'Morning']);

    expect(within(row).queryByRole('button')).not.toBeInTheDocument();
  });

  it('should colour the change 80% red when the weight rises by 0.8 kg', () => {
    // When
    renderRow({ ...ROBIN_ENTRY, changeKg: 0.8 });

    // Then
    expect(screen.getByText('+0.8 kg').style.color).toBe(
      'color-mix(in oklab, var(--color-dex-red-text) 80%, var(--color-dex-ink-muted))',
    );
  });

  it('should show a dash for the first entry and an empty note', () => {
    // When
    renderRow(OLDEST);

    // Then
    expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      '112.8 kg',
      '—',
      '',
    ]);
  });
});
