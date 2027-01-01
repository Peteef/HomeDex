import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NEWEST } from '../../../../../shared/__tests__/fixtures.ts';
import { MobileEntryRow } from '../MobileEntryRow.tsx';

describe('MobileEntryRow', () => {
  it('should open the entry when tapped', () => {
    // Given
    const onOpen = vi.fn();

    render(
      <ul>
        <MobileEntryRow entry={NEWEST} onOpen={onOpen} />
      </ul>,
    );

    const row = screen.getByRole('button');

    // When
    fireEvent.click(row);

    // Then
    expect(within(row).getByText('Tue, Dec 8, 2026')).toBeInTheDocument();
    expect(within(row).getByText('112.4 kg')).toBeInTheDocument();
    expect(within(row).getByText('After the run')).toBeInTheDocument();
    expect(within(row).getByText('−0.4 kg')).toBeInTheDocument();
    expect(onOpen).toHaveBeenCalledWith(NEWEST);
  });
});
