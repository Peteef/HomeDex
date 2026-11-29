import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CLOVER } from '../../__tests__/calendarFixtures.ts';
import { DayWateredRow } from '../DayWateredRow.tsx';

const renderRow = () => {
  const onOpen = vi.fn();

  render(
    <ul>
      <DayWateredRow plant={CLOVER} onOpen={onOpen} />
    </ul>,
  );

  return onOpen;
};

describe('DayWateredRow', () => {
  it('should name the plant, muted, with a check', () => {
    // When
    renderRow();

    // Then
    const row = screen.getByRole('button', { name: "Hoppip's clover" });
    expect(row).toHaveClass('text-dex-ink-muted', 'min-h-11');
    expect(row.querySelector('svg.lucide-check')).not.toBeNull();
  });

  it('should open the plant', () => {
    // Given
    const onOpen = renderRow();

    // When
    fireEvent.click(screen.getByRole('button'));

    // Then
    expect(onOpen).toHaveBeenCalledWith(CLOVER);
  });
});
