import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { EntryFields } from '../EntryFields.tsx';
import type { EntryFieldErrors } from '../EntryFields.tsx';

const renderFields = (errors: EntryFieldErrors = {}, onChange = vi.fn()) =>
  render(
    <EntryFields values={{ weight: '72.5', note: 'Gym' }} errors={errors} onChange={onChange} />,
  );

describe('EntryFields', () => {
  it('should show the weight in kg and the note', () => {
    // When
    renderFields();

    // Then
    expect(screen.getByRole('textbox', { name: 'Weight' })).toHaveValue('72.5');
    expect(screen.getByRole('textbox', { name: 'Weight' })).toHaveAttribute('inputmode', 'decimal');
    expect(screen.getByText('kg')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Note (optional)' })).toHaveValue('Gym');
  });

  it('should report a change of each field', () => {
    // Given
    const onChange = vi.fn();
    renderFields({}, onChange);

    // When
    fireEvent.change(screen.getByRole('textbox', { name: 'Weight' }), {
      target: { value: '73' },
    });

    fireEvent.change(screen.getByRole('textbox', { name: 'Note (optional)' }), {
      target: { value: 'Rest day' },
    });

    // Then
    expect(onChange.mock.calls).toEqual([
      ['weight', '73'],
      ['note', 'Rest day'],
    ]);
  });

  it('should show the errors next to their fields', () => {
    // When
    renderFields({ weight: 'weightOutOfRange', note: 'noteTooLong' });

    // Then
    expect(screen.getByRole('textbox', { name: 'Weight' })).toHaveAccessibleDescription(
      'Enter a weight from 20 to 300 kg.',
    );

    expect(screen.getByRole('textbox', { name: 'Note (optional)' })).toHaveAccessibleDescription(
      'Use at most 200 characters.',
    );
  });

  it('should show an invalid weight in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderFields({ weight: 'weightInvalid' });

    // Then
    expect(screen.getByRole('textbox', { name: 'Waga' })).toHaveAccessibleDescription(
      'Wpisz wagę, na przykład 72,5.',
    );

    expect(screen.getByRole('textbox', { name: 'Notatka (opcjonalnie)' })).toBeInTheDocument();
  });
});
