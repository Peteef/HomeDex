import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EntryCardFrame } from '../EntryCardFrame.tsx';

describe('EntryCardFrame', () => {
  it('should wrap its content in an article', () => {
    // When
    render(<EntryCardFrame>Card content</EntryCardFrame>);

    // Then
    expect(screen.getByRole('article')).toHaveTextContent('Card content');
  });
});
