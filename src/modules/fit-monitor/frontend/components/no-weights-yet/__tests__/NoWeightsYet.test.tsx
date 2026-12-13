import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NoWeightsYet } from '../NoWeightsYet.tsx';

describe('NoWeightsYet', () => {
  it('should invite you to add your first weight', () => {
    // Given
    const onAddWeight = vi.fn();
    render(<NoWeightsYet onAddWeight={onAddWeight} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Add weight' }));

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('No weights yet. Add your first one.');
    expect(onAddWeight).toHaveBeenCalledOnce();
  });
});
