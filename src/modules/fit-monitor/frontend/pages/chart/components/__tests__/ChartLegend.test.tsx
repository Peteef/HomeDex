import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  ALEX_ON_CHART,
  ROBIN_ON_CHART,
  SAM_WITHOUT_ENTRIES,
} from '../../../../../shared/__tests__/fixtures.ts';
import type { ShownUser } from '../../../../../shared/api.ts';
import { ChartLegend } from '../ChartLegend.tsx';

const artOfRobin = ({ id }: ShownUser) =>
  id === ROBIN_ON_CHART.id ? '/media/partners/partner-03.webp' : null;

const imageIn = (element: Element | null | undefined): HTMLImageElement => {
  const image = element?.querySelector('img');

  if (!image) {
    throw new Error('The image did not render');
  }

  return image;
};

describe('ChartLegend', () => {
  it('should name every shown user next to a mark in their colour', () => {
    // When
    render(
      <ChartLegend
        users={[ALEX_ON_CHART, ROBIN_ON_CHART, SAM_WITHOUT_ENTRIES]}
        partnerArtOf={() => null}
      />,
    );

    // Then
    const items = within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Alex', 'Robin', 'Sam']);

    expect(items[2]?.firstElementChild).toHaveAttribute(
      'style',
      'background-color: var(--color-dex-series-3);',
    );
  });

  it('should show the partner sprite between the mark and the name when the user has one', () => {
    // Given
    render(<ChartLegend users={[ALEX_ON_CHART, ROBIN_ON_CHART]} partnerArtOf={artOfRobin} />);

    const [alex, robin] = within(screen.getByRole('list', { name: 'Legend' })).getAllByRole(
      'listitem',
    );

    const sprite = imageIn(robin);

    // When
    fireEvent.load(sprite);

    // Then
    expect(sprite).not.toHaveClass('invisible');
    expect(alex?.querySelector('img')).toBeNull();
    expect(sprite).toHaveAttribute('src', '/media/partners/partner-03.webp');
    expect(robin?.children[1]).toBe(sprite);
    expect(robin).toHaveTextContent(/^Robin$/);
  });

  it('should hide the sprite until it loads', () => {
    // When
    render(<ChartLegend users={[ROBIN_ON_CHART]} partnerArtOf={artOfRobin} />);

    // Then
    const [robin] = within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');
    expect(imageIn(robin)).toHaveClass('invisible');
  });

  it('should keep only the mark when the sprite fails to load', () => {
    // Given
    render(<ChartLegend users={[ROBIN_ON_CHART]} partnerArtOf={artOfRobin} />);
    const [robin] = within(screen.getByRole('list', { name: 'Legend' })).getAllByRole('listitem');

    // When
    fireEvent.error(imageIn(robin));

    // Then
    expect(robin?.querySelector('img')).toBeNull();

    expect(robin?.firstElementChild).toHaveAttribute(
      'style',
      'background-color: var(--color-dex-series-2);',
    );
  });
});
