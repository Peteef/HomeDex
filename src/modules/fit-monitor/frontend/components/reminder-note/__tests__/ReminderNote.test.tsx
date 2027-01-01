import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { ReminderNote } from '../ReminderNote.tsx';

const renderNote = (daysSinceLastEntry: number, onAddWeight = vi.fn()) =>
  render(<ReminderNote daysSinceLastEntry={daysSinceLastEntry} onAddWeight={onAddWeight} />);

describe('ReminderNote', () => {
  it.each([
    [1, 'Your last weight is 1 day old.'],
    [2, 'Your last weight is 2 days old.'],
    [5, 'Your last weight is 5 days old.'],
    [22, 'Your last weight is 22 days old.'],
  ])('should say how old your last weight is when it is %i days', (days, message) => {
    // When
    renderNote(days);

    // Then
    expect(screen.getByText(message)).toBeInTheDocument();
  });

  it.each([
    [1, 'Twoja ostatnia waga ma 1 dzień.'],
    [2, 'Twoja ostatnia waga ma 2 dni.'],
    [5, 'Twoja ostatnia waga ma 5 dni.'],
    [22, 'Twoja ostatnia waga ma 22 dni.'],
  ])('should use the Polish plural form when it is %i days', async (days, message) => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderNote(days);

    // Then
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dodaj wagę' })).toBeInTheDocument();
  });

  it('should call back when Add weight is pressed', () => {
    // Given
    const onAddWeight = vi.fn();
    renderNote(9, onAddWeight);

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Add weight' }));

    // Then
    expect(onAddWeight).toHaveBeenCalledOnce();
  });
});
