import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  ALEX_ON_CHART,
  ROBIN_ON_CHART,
  SAM_WITHOUT_ENTRIES,
} from '../../../../../shared/__tests__/fixtures.ts';
import type { ChartUser } from '../../../../../shared/api.ts';
import { ChartLegend } from '../ChartLegend.tsx';

const artOfRobin = ({ id }: ChartUser) =>
  id === ROBIN_ON_CHART.id ? '/media/modules/fit-monitor/partner-03.webp' : null;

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
    const hiddenWhileLoading = sprite.classList.contains('invisible');

    // When
    fireEvent.load(sprite);

    // Then
    expect(hiddenWhileLoading).toBe(true);
    expect(sprite).not.toHaveClass('invisible');
    expect(alex?.querySelector('img')).toBeNull();
    expect(sprite).toHaveAttribute('src', '/media/modules/fit-monitor/partner-03.webp');
    expect(robin?.children[1]).toBe(sprite);
    expect(robin).toHaveTextContent(/^Robin$/);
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
