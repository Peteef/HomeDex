import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AssetImage } from '../AssetImage.tsx';

const ART = '/media/modules/shopping-list/banner.webp';
const OTHER_ART = '/media/modules/shopping-list/basket.webp';

const imageIn = (container: HTMLElement): HTMLImageElement => {
  const image = container.querySelector('img');

  if (!image) {
    throw new Error('The art did not render');
  }

  return image;
};

describe('AssetImage', () => {
  it('should hide the image when it is still loading', () => {
    // When
    const { container } = render(<AssetImage src={ART} />);

    // Then
    expect(imageIn(container)).toHaveAttribute('src', ART);
    expect(imageIn(container)).toHaveClass('invisible');
  });

  it('should show the image when it has loaded', () => {
    // Given
    const { container } = render(<AssetImage src={ART} />);

    // When
    fireEvent.load(imageIn(container));

    // Then
    expect(imageIn(container)).not.toHaveClass('invisible');
  });

  it('should render nothing when the image fails to load', () => {
    // Given
    const { container } = render(<AssetImage src={ART} />);

    // When
    fireEvent.error(imageIn(container));

    // Then
    expect(container).toBeEmptyDOMElement();
  });

  it('should hide the image from screen readers when shown', () => {
    // Given
    const { container } = render(<AssetImage src={ART} />);

    // When
    fireEvent.load(imageIn(container));

    // Then
    expect(imageIn(container)).toHaveAttribute('alt', '');
    expect(imageIn(container)).toHaveAttribute('aria-hidden', 'true');
  });

  it('should try again when the src changes after a failure', () => {
    // Given
    const { container, rerender } = render(<AssetImage src={ART} />);
    fireEvent.error(imageIn(container));

    // When
    rerender(<AssetImage src={OTHER_ART} />);

    // Then
    expect(imageIn(container)).toHaveAttribute('src', OTHER_ART);
    expect(imageIn(container)).toHaveClass('invisible');
  });

  it('should hide the image again when the src changes after it has loaded', () => {
    // Given
    const { container, rerender } = render(<AssetImage src={ART} />);
    fireEvent.load(imageIn(container));

    // When
    rerender(<AssetImage src={OTHER_ART} />);

    // Then
    expect(imageIn(container)).toHaveAttribute('src', OTHER_ART);
    expect(imageIn(container)).toHaveClass('invisible');
  });

  it('should show the new image when the src changes while still loading', () => {
    // Given
    const { container, rerender } = render(<AssetImage src={ART} />);
    rerender(<AssetImage src={OTHER_ART} />);

    // When
    fireEvent.load(imageIn(container));

    // Then
    expect(imageIn(container)).toHaveAttribute('src', OTHER_ART);
    expect(imageIn(container)).not.toHaveClass('invisible');
  });

  it('should add the given class names to the image', () => {
    // When
    const { container } = render(<AssetImage src={ART} className="size-24" />);

    // Then
    expect(imageIn(container)).toHaveClass('size-24');
  });
});
