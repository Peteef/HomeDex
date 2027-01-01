import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Section } from '../Section.tsx';

describe('Section', () => {
  it('should be a region named by its heading', () => {
    // When
    render(
      <Section heading="Entries">
        <p>Sample content</p>
      </Section>,
    );

    // Then
    expect(screen.getByRole('region', { name: 'Entries' })).toHaveTextContent('Sample content');
  });

  it('should keep the heading for screen readers only from lg', () => {
    // When
    render(<Section heading="Entries" />);

    // Then
    expect(screen.getByRole('heading', { level: 2, name: 'Entries' })).toHaveClass('lg:sr-only');
  });
});
