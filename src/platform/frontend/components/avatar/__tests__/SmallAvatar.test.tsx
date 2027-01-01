import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SmallAvatar } from '../SmallAvatar.tsx';

const ART = '/media/partners/partner-03.webp';

describe('SmallAvatar', () => {
  it('should show the initial without a partner', () => {
    // When
    const { container } = render(<SmallAvatar name="Lee" art={null} />);

    // Then
    expect(container.firstElementChild).toHaveTextContent('L');
    expect(container.querySelector('img')).toBeNull();
  });

  it('should show the sprite over the initial when given', () => {
    // When
    const { container } = render(<SmallAvatar name="Lee" art={ART} />);

    // Then
    expect(container.firstElementChild).toHaveTextContent('L');
    expect(container.querySelector('img')).toHaveAttribute('src', ART);
  });

  it('should have its own size', () => {
    // When
    const { container } = render(<SmallAvatar name="Lee" art={null} />);

    // Then
    expect(container.firstElementChild).toHaveClass('size-11');
  });

  it('should keep only the initial when the sprite fails to load', () => {
    // Given
    const { container } = render(<SmallAvatar name="Lee" art={ART} />);
    const sprite = container.querySelector('img');

    if (!sprite) {
      throw new Error('The sprite did not render');
    }

    // When
    fireEvent.error(sprite);

    // Then
    expect(container.querySelector('img')).toBeNull();
    expect(container.firstElementChild).toHaveTextContent('L');
  });
});
