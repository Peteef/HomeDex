import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyEntries } from '../EmptyEntries.tsx';

describe('EmptyEntries', () => {
  it('should say there are no entries', () => {
    // When
    render(<EmptyEntries />);

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('No entries');
  });
});
