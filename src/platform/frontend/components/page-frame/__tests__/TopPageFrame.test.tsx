import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TopPageFrame } from '../TopPageFrame.tsx';

describe('TopPageFrame', () => {
  it('should show the page inside main', () => {
    // When
    render(
      <TopPageFrame version="1.2.3">
        <h1>Hi</h1>
      </TopPageFrame>,
    );

    // Then
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { name: 'Hi' }));
  });

  it('should show the footer with the app version below the page', () => {
    // When
    render(
      <TopPageFrame version="1.2.3">
        <h1>Hi</h1>
      </TopPageFrame>,
    );

    // Then
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      'HomeDex v1.2.3 · Developed by Peteef · 2026',
    );

    expect(screen.getByRole('main')).not.toContainElement(screen.getByRole('contentinfo'));
  });

  it('should start the page at the top and give the rest of the screen to the footer', () => {
    // When
    render(
      <TopPageFrame version="1.2.3">
        <h1>Hi</h1>
      </TopPageFrame>,
    );

    // Then
    expect(screen.getByRole('main').parentElement).toHaveClass('flex', 'min-h-dvh', 'flex-col');
    expect(screen.getByRole('main').nextElementSibling).toHaveClass('flex-1');
  });
});
