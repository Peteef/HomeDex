import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { calendarFormat } from '../../internal/calendarFormat.ts';
import { DesktopMoreButton } from '../DesktopMoreButton.tsx';

const renderButton = () => {
  const onShowDay = vi.fn();

  render(
    <DesktopMoreButton
      date="2026-11-24"
      count={3}
      visibility="hidden [@media(height>=76rem)]:inline-flex"
      format={calendarFormat('en')}
      onShowDay={onShowDay}
    />,
  );

  return onShowDay;
};

describe('DesktopMoreButton', () => {
  it('should say how many more, and on which day for screen readers', () => {
    // When
    renderButton();

    // Then
    const more = screen.getByRole('button', { name: '+3 more, on Tuesday, November 24' });
    expect(more).toHaveClass('h-6', 'hidden', '[@media(height>=76rem)]:inline-flex');
  });

  it('should show the whole day', () => {
    // Given
    const onShowDay = renderButton();

    // When
    fireEvent.click(screen.getByRole('button'));

    // Then
    expect(onShowDay).toHaveBeenCalledWith('2026-11-24');
  });
});
