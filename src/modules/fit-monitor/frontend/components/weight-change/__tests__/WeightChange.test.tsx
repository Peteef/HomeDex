import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WeightChange } from '../WeightChange.tsx';

describe('WeightChange', () => {
  it('should show a loss with its sign in green', () => {
    // When
    render(<WeightChange changeKg={-0.4} text="−0.4 kg" />);

    // Then
    expect(screen.getByText('−0.4 kg').style.color).toBe(
      'color-mix(in oklab, var(--color-dex-green-text) 40%, var(--color-dex-ink-muted))',
    );
  });

  it('should show a gain with its sign in red', () => {
    // When
    render(<WeightChange changeKg={1.2} text="+1.2 kg" />);

    // Then
    expect(screen.getByText('+1.2 kg').style.color).toBe(
      'color-mix(in oklab, var(--color-dex-red-text) 100%, var(--color-dex-ink-muted))',
    );
  });

  it('should show no change in the neutral colour', () => {
    // When
    render(<WeightChange changeKg={null} text="—" />);

    // Then
    expect(screen.getByText('—').style.color).toBe('var(--color-dex-ink-muted)');
  });
});
