import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CountPill } from '../CountPill.tsx';

describe('CountPill', () => {
  it('should show the count', () => {
    // When
    const { container } = render(<CountPill count={7} />);

    // Then
    expect(container).toHaveTextContent(/^7$/);
  });

  it.each([
    [99, '99'],
    [100, '99+'],
    [1234, '99+'],
  ])('should show %i as %s', (count, shown) => {
    // When
    const { container } = render(<CountPill count={count} />);

    // Then
    expect(container.textContent).toBe(shown);
  });

  it('should hide the count from screen readers', () => {
    // When
    const { container } = render(<CountPill count={7} />);

    // Then
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });
});
