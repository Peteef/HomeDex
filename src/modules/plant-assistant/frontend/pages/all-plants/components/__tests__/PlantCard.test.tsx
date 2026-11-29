import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlantSummary } from '../../../../features/plants/index.ts';
import { PlantCard } from '../PlantCard.tsx';

const FERN: PlantSummary = {
  id: 1,
  name: "Bulbasaur's fern",
  description: null,
  tags: ['Living room', 'Shade'],
  photoId: null,
  lastWateredOn: '2026-11-18',
  nextWateringOn: '2026-11-25',
  daysUntil: -3,
  urgency: 'overdue',
};

const renderCard = (shown: PlantSummary = FERN) => {
  const handlers = { onOpen: vi.fn(), onSelectTag: vi.fn() };

  render(
    <ul>
      <PlantCard plant={shown} {...handlers} />
    </ul>,
  );

  return handlers;
};

const card = () => screen.getByRole('button', { name: /Bulbasaur's fern/ });

describe('PlantCard', () => {
  it('should open the plant when the card is clicked', () => {
    // Given
    const { onOpen } = renderCard();

    // When
    fireEvent.click(card());

    // Then
    expect(onOpen).toHaveBeenCalledExactlyOnceWith(FERN);
  });

  it('should name the card after the plant and its urgency', () => {
    // When
    renderCard();

    // Then
    expect(card()).toHaveAccessibleName(/^Bulbasaur's fern.*3 days overdue$/);
  });

  it('should select a tag from the card', () => {
    // Given
    const { onSelectTag, onOpen } = renderCard();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Show plants tagged Shade' }));

    // Then
    expect(onSelectTag).toHaveBeenCalledExactlyOnceWith('Shade');
    expect(onOpen).not.toHaveBeenCalled();
    expect(within(card()).queryByText('Shade')).not.toBeInTheDocument();
  });

  it('should show a 4:3 placeholder without a photo', () => {
    // When
    renderCard();

    // Then
    expect(within(card()).queryByRole('img')).not.toBeInTheDocument();
    expect(card().firstElementChild).toHaveClass('aspect-[4/3]', 'w-full');
  });

  it('should show the photo of the plant', () => {
    // When
    renderCard({ ...FERN, photoId: 4 });

    // Then
    expect(card().querySelector('img')).toHaveAttribute(
      'src',
      '/api/m/plant-assistant/plants/1/photo?v=4',
    );
  });
});
