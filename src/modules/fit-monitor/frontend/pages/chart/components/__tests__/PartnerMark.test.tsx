import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PartnerMark } from '../PartnerMark.tsx';

const markOf = (username: string) => {
  const { container } = render(<PartnerMark username={username} colour={2} src={null} />);
  return container.firstElementChild;
};

const imageIn = (element: Element | null | undefined): HTMLImageElement => {
  const image = element?.querySelector('img');

  if (!image) {
    throw new Error('The image did not render');
  }

  return image;
};

describe('PartnerMark', () => {
  it('should show the first letter in upper case', () => {
    // When
    const mark = markOf('jordan');

    // Then
    expect(mark).toHaveTextContent(/^J$/);
  });

  it('should handle an emoji or accented first letter', () => {
    // When
    const accented = markOf('émile');
    const emoji = markOf('👩‍👩‍👧 family');

    // Then
    expect(accented).toHaveTextContent(/^É$/);
    expect(emoji).toHaveTextContent(/^👩‍👩‍👧$/u);
  });

  it("should draw a ring in the user's series colour, hidden from screen readers", () => {
    // When
    const mark = markOf('Alex');

    // Then
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('style', 'border-color: var(--color-dex-series-2);');
  });

  it('should hide the sprite until it loads', () => {
    // When
    const { container } = render(
      <PartnerMark username="Alex" colour={1} src="/media/partners/partner-03.webp" />,
    );

    // Then
    expect(imageIn(container)).toHaveClass('invisible');
  });

  it('should show the sprite over the initial when given', () => {
    // Given
    const { container } = render(
      <PartnerMark username="Alex" colour={1} src="/media/partners/partner-03.webp" />,
    );

    const sprite = imageIn(container);

    // When
    fireEvent.load(sprite);

    // Then
    expect(sprite).toHaveAttribute('src', '/media/partners/partner-03.webp');
    expect(sprite).not.toHaveClass('invisible');
    expect(container.firstElementChild).toHaveTextContent(/^A$/);
  });

  it('should keep only the initial when the sprite fails to load', () => {
    // Given
    const { container } = render(
      <PartnerMark username="Alex" colour={1} src="/media/partners/partner-03.webp" />,
    );

    // When
    fireEvent.error(imageIn(container));

    // Then
    expect(container.querySelector('img')).toBeNull();
    expect(container.firstElementChild).toHaveTextContent(/^A$/);
  });

  it('should show no sprite without a partner', () => {
    // When
    const { container } = render(<PartnerMark username="Alex" colour={1} src={null} />);

    // Then
    expect(container.querySelector('img')).toBeNull();
  });
});
