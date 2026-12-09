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

  it('should hide the count from screen readers', () => {
    // When
    const { container } = render(<CountPill count={7} />);

    // Then
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });
});
