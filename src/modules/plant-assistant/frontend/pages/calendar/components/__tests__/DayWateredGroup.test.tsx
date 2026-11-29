import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CLOVER, SUNFLOWER } from '../../__tests__/calendarFixtures.ts';
import { DayWateredGroup } from '../DayWateredGroup.tsx';

describe('DayWateredGroup', () => {
  it('should list the watered plants under its name', () => {
    // When
    render(<DayWateredGroup watered={[CLOVER, SUNFLOWER]} onOpen={vi.fn()} />);

    // Then
    const group = screen.getByRole('list', { name: 'Watered' });

    expect(
      within(group)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(["Hoppip's clover", "Sunkern's sunflower"]);
  });

  it('should open a plant', () => {
    // Given
    const onOpen = vi.fn();
    render(<DayWateredGroup watered={[CLOVER, SUNFLOWER]} onOpen={onOpen} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: "Sunkern's sunflower" }));

    // Then
    expect(onOpen).toHaveBeenCalledWith(SUNFLOWER);
  });
});
