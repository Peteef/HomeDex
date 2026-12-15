import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WeightChange } from '../WeightChange.tsx';

describe('WeightChange', () => {
  it('should colour a loss green by its size when the weight drops', () => {
    // When
    render(<WeightChange changeKg={-0.4}>−0.4 kg</WeightChange>);

    // Then
    expect(screen.getByText('−0.4 kg').style.color).toBe(
      'color-mix(in oklab, var(--color-dex-green-text) 40%, var(--color-dex-ink-muted))',
    );
  });

  it('should colour a gain fully red when the weight rises by more than 1 kg', () => {
    // When
    render(<WeightChange changeKg={1.2}>+1.2 kg</WeightChange>);

    // Then
    expect(screen.getByText('+1.2 kg').style.color).toBe(
      'color-mix(in oklab, var(--color-dex-red-text) 100%, var(--color-dex-ink-muted))',
    );
  });

  it('should show the neutral colour when the weight stays the same', () => {
    // When
    render(<WeightChange changeKg={0}>0.0 kg</WeightChange>);

    // Then
    expect(screen.getByText('0.0 kg').style.color).toBe('var(--color-dex-ink-muted)');
  });

  it('should show the neutral colour when there is no earlier entry', () => {
    // When
    render(<WeightChange changeKg={null}>—</WeightChange>);

    // Then
    expect(screen.getByText('—').style.color).toBe('var(--color-dex-ink-muted)');
  });
});
