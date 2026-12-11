import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { DeleteEntryButton } from '../DeleteEntryButton.tsx';

describe('DeleteEntryButton', () => {
  it('should be named with the date of the entry', () => {
    // When
    render(<DeleteEntryButton date="2026-12-08" onDelete={vi.fn()} />);

    // Then
    expect(
      screen.getByRole('button', { name: 'Delete the entry of Tue, Dec 8, 2026' }),
    ).toBeInTheDocument();
  });

  it('should be named in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    render(<DeleteEntryButton date="2026-12-08" onDelete={vi.fn()} />);

    // Then
    expect(
      screen.getByRole('button', { name: 'Usuń wpis z dnia wt., 8 gru 2026' }),
    ).toBeInTheDocument();
  });

  it('should delete when pressed', () => {
    // Given
    const onDelete = vi.fn();
    render(<DeleteEntryButton date="2026-12-08" onDelete={onDelete} />);

    // When
    fireEvent.click(screen.getByRole('button'));

    // Then
    expect(onDelete).toHaveBeenCalledOnce();
  });
});
