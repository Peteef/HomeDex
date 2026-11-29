import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CLOVER } from '../../__tests__/calendarFixtures.ts';
import { DesktopWateredName } from '../DesktopWateredName.tsx';

const renderName = () => {
  const onOpen = vi.fn();

  render(
    <ul>
      <DesktopWateredName plant={CLOVER} onOpen={onOpen} />
    </ul>,
  );

  return onOpen;
};

describe('DesktopWateredName', () => {
  it('should name the watered plant, muted, with a check', () => {
    // When
    renderName();

    // Then
    const name = screen.getByRole('button', { name: "Hoppip's clover, watered" });
    expect(name).toHaveClass('border-l-2', 'border-dex-green-text', 'text-dex-ink-muted', 'h-6');
    expect(name.querySelector('svg.lucide-check')).not.toBeNull();
  });

  it('should open the plant', () => {
    // Given
    const onOpen = renderName();

    // When
    fireEvent.click(screen.getByRole('button'));

    // Then
    expect(onOpen).toHaveBeenCalledWith(CLOVER);
  });
});
