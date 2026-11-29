import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { DraftRestoredNote } from '../DraftRestoredNote.tsx';

describe('DraftRestoredNote', () => {
  it('should say the unsaved changes are back', () => {
    // When
    render(<DraftRestoredNote onStartOver={vi.fn()} />);

    // Then
    expect(screen.getByText('Unsaved changes restored.')).toBeInTheDocument();
  });

  it('should start over', () => {
    // Given
    const onStartOver = vi.fn();
    render(<DraftRestoredNote onStartOver={onStartOver} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));

    // Then
    expect(onStartOver).toHaveBeenCalledOnce();
  });

  it('should not submit the form around it', () => {
    // Given
    const onSubmit = vi.fn();

    render(
      <form onSubmit={onSubmit}>
        <DraftRestoredNote onStartOver={vi.fn()} />
      </form>,
    );

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));

    // Then
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('should show its text in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    render(<DraftRestoredNote onStartOver={vi.fn()} />);

    // Then
    expect(screen.getByText('Przywrócono niezapisane zmiany.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zacznij od nowa' })).toBeInTheDocument();
  });
});
