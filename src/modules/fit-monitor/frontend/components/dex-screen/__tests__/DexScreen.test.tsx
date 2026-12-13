import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DexScreen } from '../DexScreen.tsx';

describe('DexScreen', () => {
  it('should show the controls and the screen content', () => {
    // When
    render(
      <DexScreen
        controls={<button type="button">Control</button>}
        wideControls={<button type="button">Wide control</button>}
      >
        <p>Screen content</p>
      </DexScreen>,
    );

    // Then
    expect(screen.getByRole('button', { name: 'Control' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Wide control' })).toBeInTheDocument();
    expect(screen.getByText('Screen content')).toBeInTheDocument();
  });

  it('should hide its lights from screen readers', () => {
    // When
    const { container } = render(
      <DexScreen
        controls={<button type="button">Control</button>}
        wideControls={<button type="button">Wide control</button>}
      >
        <p>Screen content</p>
      </DexScreen>,
    );

    // Then
    const lights = container.querySelectorAll('[aria-hidden] > span');
    expect(lights).toHaveLength(4);
  });
});
