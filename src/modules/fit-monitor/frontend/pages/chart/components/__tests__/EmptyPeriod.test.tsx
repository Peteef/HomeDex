import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyPeriod } from '../EmptyPeriod.tsx';

const ART = '/media/modules/shopping-list/basket.webp';

describe('EmptyPeriod', () => {
  it('should say that the period has no weights', () => {
    // When
    render(<EmptyPeriod artSrc={ART} />);

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('No weights in this period.');
  });

  it('should show its art above the message', () => {
    // When
    const { container } = render(<EmptyPeriod artSrc={ART} />);

    // Then
    const art = container.querySelector('img');
    expect(art).toHaveAttribute('src', ART);

    expect(art?.compareDocumentPosition(screen.getByRole('status'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('should leave no image when its art is missing', () => {
    // Given
    const { container } = render(<EmptyPeriod artSrc={ART} />);

    // When
    container.querySelectorAll('img').forEach((image) => fireEvent.error(image));

    // Then
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('No weights in this period.');
  });
});
