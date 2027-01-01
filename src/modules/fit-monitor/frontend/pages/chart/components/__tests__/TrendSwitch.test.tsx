import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TrendSwitch } from '../TrendSwitch.tsx';

describe('TrendSwitch', () => {
  it('should be a checked box named Trend when the trend is on', () => {
    // When
    render(<TrendSwitch on onToggle={vi.fn()} />);

    // Then
    expect(screen.getByRole('checkbox', { name: 'Trend' })).toBeChecked();
  });

  it('should turn the trend off when checked and clicked', () => {
    // Given
    const onToggle = vi.fn();
    render(<TrendSwitch on onToggle={onToggle} />);

    // When
    fireEvent.click(screen.getByRole('checkbox', { name: 'Trend' }));

    // Then
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('should turn the trend on when unchecked and clicked', () => {
    // Given
    const onToggle = vi.fn();
    render(<TrendSwitch on={false} onToggle={onToggle} />);

    // When
    fireEvent.click(screen.getByRole('checkbox', { name: 'Trend' }));

    // Then
    expect(onToggle).toHaveBeenCalledWith(true);
  });
});
