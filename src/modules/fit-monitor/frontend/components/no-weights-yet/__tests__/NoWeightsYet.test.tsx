import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NoWeightsYet } from '../NoWeightsYet.tsx';

const ART = '/media/modules/shopping-list/basket.webp';

const renderEmptyState = (onAddWeight = vi.fn()) =>
  render(<NoWeightsYet artSrc={ART} onAddWeight={onAddWeight} />);

describe('NoWeightsYet', () => {
  it('should invite you to add your first weight', () => {
    // Given
    const onAddWeight = vi.fn();
    renderEmptyState(onAddWeight);

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Add weight' }));

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('No weights yet. Add your first one.');
    expect(onAddWeight).toHaveBeenCalledOnce();
  });

  it('should show its art above the message', () => {
    // When
    const { container } = renderEmptyState();

    // Then
    const art = container.querySelector('img');
    expect(art).toHaveAttribute('src', ART);

    expect(art?.compareDocumentPosition(screen.getByRole('status'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('should leave no image when its art is missing', () => {
    // Given
    const { container } = renderEmptyState();

    // When
    container.querySelectorAll('img').forEach((image) => fireEvent.error(image));

    // Then
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('No weights yet. Add your first one.');
  });
});
