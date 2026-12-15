import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { ImportResult } from '../ImportResult.tsx';

const ANSWER = { added: 210, replaced: 3, unchanged: 5 };

describe('ImportResult', () => {
  it('should say how many entries were added and replaced', () => {
    // When
    render(<ImportResult answer={ANSWER} onClose={vi.fn()} />);

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Added 210, replaced 3.');
  });

  it('should close when Close is pressed', () => {
    // Given
    const onClose = vi.fn();
    render(<ImportResult answer={ANSWER} onClose={onClose} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Then
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should say it in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    render(<ImportResult answer={ANSWER} onClose={vi.fn()} />);

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Dodano: 210, zastąpiono: 3.');
    expect(screen.getByRole('button', { name: 'Zamknij' })).toBeInTheDocument();
  });
});
