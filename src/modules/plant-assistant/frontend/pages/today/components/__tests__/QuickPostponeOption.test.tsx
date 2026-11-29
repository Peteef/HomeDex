import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuickPostponeOption } from '../QuickPostponeOption.tsx';

describe('QuickPostponeOption', () => {
  it('should choose its days when picked', () => {
    // Given
    const onChoose = vi.fn();

    render(
      <QuickPostponeOption
        days={2}
        label="2 days"
        checked={false}
        disabled={false}
        onChoose={onChoose}
      />,
    );

    // When
    fireEvent.click(screen.getByRole('radio', { name: '2 days' }));

    // Then
    expect(onChoose).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('should be checked when chosen', () => {
    // When
    render(
      <QuickPostponeOption days={2} label="2 days" checked disabled={false} onChoose={vi.fn()} />,
    );

    // Then
    expect(screen.getByRole('radio', { name: '2 days' })).toBeChecked();
  });

  it('should be disabled while postponing', () => {
    // When
    render(
      <QuickPostponeOption days={2} label="2 days" checked={false} disabled onChoose={vi.fn()} />,
    );

    // Then
    expect(screen.getByRole('radio', { name: '2 days' })).toBeDisabled();
  });
});
