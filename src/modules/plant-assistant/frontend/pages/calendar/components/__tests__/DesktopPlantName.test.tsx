import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CalendarPlant } from '../../../../features/calendar/index.ts';
import { ALOE, FERN } from '../../__tests__/calendarFixtures.ts';
import { DesktopPlantName } from '../DesktopPlantName.tsx';

const renderName = (plant: CalendarPlant) => {
  const onOpen = vi.fn();

  render(
    <ul>
      <DesktopPlantName plant={plant} onOpen={onOpen} />
    </ul>,
  );

  return onOpen;
};

describe('DesktopPlantName', () => {
  it('should name the plant, with its urgency for screen readers', () => {
    // When
    renderName(FERN);

    // Then
    expect(
      screen.getByRole('button', { name: "Bulbasaur's fern, 3 days overdue" }),
    ).toBeInTheDocument();
  });

  it('should stand out in red when the plant is overdue', () => {
    // When
    renderName(FERN);

    // Then
    expect(screen.getByRole('button')).toHaveClass(
      'border-l-2',
      'border-dex-red',
      'bg-dex-red-soft',
      'text-dex-red-text',
    );
  });

  it('should be plain ink when the plant is not overdue', () => {
    // When
    renderName(ALOE);

    // Then
    const name = screen.getByRole('button', { name: "Oddish's aloe, Today" });
    expect(name).toHaveClass('border-l-2', 'border-dex-blue', 'text-dex-ink', 'h-6');
    expect(name).not.toHaveClass('bg-dex-red-soft');
  });

  it('should open the plant', () => {
    // Given
    const onOpen = renderName(ALOE);

    // When
    fireEvent.click(screen.getByRole('button'));

    // Then
    expect(onOpen).toHaveBeenCalledWith(ALOE);
  });
});
