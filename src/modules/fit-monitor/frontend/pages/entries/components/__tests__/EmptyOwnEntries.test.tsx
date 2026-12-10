import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EmptyOwnEntries } from '../EmptyOwnEntries.tsx';

describe('EmptyOwnEntries', () => {
  it('should invite you to add your first weight', () => {
    // Given
    const onAddWeight = vi.fn();
    render(<EmptyOwnEntries onAddWeight={onAddWeight} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Add weight' }));

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('No weights yet. Add your first one.');
    expect(onAddWeight).toHaveBeenCalledOnce();
  });
});
