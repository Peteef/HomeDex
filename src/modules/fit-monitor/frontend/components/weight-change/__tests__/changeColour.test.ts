import { describe, expect, it } from 'vitest';
import { changeColour } from '../changeColour.ts';

describe('changeColour', () => {
  it('should give 10% green when the weight drops by 0.1 kg', () => {
    // When / Then
    expect(changeColour(-0.1)).toBe(
      'color-mix(in oklab, var(--color-dex-green-text) 10%, var(--color-dex-ink-muted))',
    );
  });

  it('should give 40% red when the weight rises by 0.4 kg', () => {
    // When / Then
    expect(changeColour(0.4)).toBe(
      'color-mix(in oklab, var(--color-dex-red-text) 40%, var(--color-dex-ink-muted))',
    );
  });

  it('should give the full green when the weight drops by exactly 1 kg', () => {
    // When / Then
    expect(changeColour(-1)).toBe(
      'color-mix(in oklab, var(--color-dex-green-text) 100%, var(--color-dex-ink-muted))',
    );
  });

  it('should give the full red when the weight rises by more than 1 kg', () => {
    // When / Then
    expect(changeColour(2.5)).toBe(
      'color-mix(in oklab, var(--color-dex-red-text) 100%, var(--color-dex-ink-muted))',
    );
  });

  it('should give the full green when the weight drops by many kilograms over a period', () => {
    // When / Then
    expect(changeColour(-18.4)).toBe(
      'color-mix(in oklab, var(--color-dex-green-text) 100%, var(--color-dex-ink-muted))',
    );
  });

  it('should give the neutral colour when the weight stays the same', () => {
    // When / Then
    expect(changeColour(0)).toBe('var(--color-dex-ink-muted)');
  });

  it('should give the neutral colour when there is no earlier entry', () => {
    // When / Then
    expect(changeColour(null)).toBe('var(--color-dex-ink-muted)');
  });
});
