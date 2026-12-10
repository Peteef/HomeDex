import { fireEvent, render, screen } from '@testing-library/react';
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

    // When
    fireEvent.click(
      screen.getByRole('button', { name: 'Tue, Dec 8, 2026 112.4 kg After the run −0.4 kg' }),
    );

    // Then
    expect(onOpen).toHaveBeenCalledWith(NEWEST);
  });
});
