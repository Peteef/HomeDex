import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SeriesMark } from '../SeriesMark.tsx';

describe('SeriesMark', () => {
  it("should draw a mark in the user's series colour, hidden from screen readers", () => {
    // When
    const { container } = render(<SeriesMark colour={2} />);

    // Then
    const mark = container.firstElementChild;
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('style', 'background-color: var(--color-dex-series-2);');
  });
});
