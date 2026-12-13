import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyPeriod } from '../EmptyPeriod.tsx';

describe('EmptyPeriod', () => {
  it('should say that the period has no weights', () => {
    // When
    render(<EmptyPeriod />);

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('No weights in this period.');
  });
});
