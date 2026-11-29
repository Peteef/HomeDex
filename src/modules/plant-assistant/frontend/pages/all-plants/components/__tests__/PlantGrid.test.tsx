import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlantSummary } from '../../../../features/plants/index.ts';
import { PlantGrid } from '../PlantGrid.tsx';

const plant = (id: number, name: string, overrides: Partial<PlantSummary> = {}): PlantSummary => ({
  id,
  name,
  description: null,
  tags: [],
  photoId: null,
  lastWateredOn: '2026-11-18',
  nextWateringOn: '2026-11-25',
  daysUntil: 5,
  urgency: 'later',
  ...overrides,
});

const FERN = plant(1, "Bulbasaur's fern", {
  tags: ['Living room', 'Shade'],
  daysUntil: -3,
  urgency: 'overdue',
});

const CACTUS = plant(2, "Cacnea's cactus");

describe('PlantGrid', () => {
  it('should show a card per plant', () => {
    // When
    render(<PlantGrid plants={[CACTUS, FERN]} onOpen={vi.fn()} onSelectTag={vi.fn()} />);

    // Then
    expect(
      screen.getAllByRole('button', { name: /cactus|fern/ }).map((card) => card.textContent),
    ).toEqual(["Cacnea's cactusIn 5 days", "Bulbasaur's fern3 days overdue"]);
  });

  it('should open the plant whose card is pressed', () => {
    // Given
    const onOpen = vi.fn();
    render(<PlantGrid plants={[FERN, CACTUS]} onOpen={onOpen} onSelectTag={vi.fn()} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: /Cacnea's cactus/ }));

    // Then
    expect(onOpen).toHaveBeenCalledExactlyOnceWith(CACTUS);
  });

  it('should select the tag that is pressed', () => {
    // Given
    const onSelectTag = vi.fn();
    render(<PlantGrid plants={[FERN]} onOpen={vi.fn()} onSelectTag={onSelectTag} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Show plants tagged Shade' }));

    // Then
    expect(onSelectTag).toHaveBeenCalledExactlyOnceWith('Shade');
  });
});
