import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { ALEX, ROBIN } from '../../../../../shared/__tests__/fixtures.ts';
import { YOU } from '../../../../features/entries/index.ts';
import { UserPicker } from '../UserPicker.tsx';

const SAM = { id: 3, username: 'Sam', isYou: false, colour: 3 };

const picker = () => screen.getByRole('combobox', { name: 'Whose entries' });

const optionTexts = () => screen.getAllByRole('option').map((option) => option.textContent);

describe('UserPicker', () => {
  it('should list you first, marked, then the others in the given order', () => {
    // When
    render(<UserPicker users={[ROBIN, ALEX, SAM]} picked={YOU} onPick={vi.fn()} />);

    // Then
    expect(optionTexts()).toEqual(['Alex (you)', 'Robin', 'Sam']);
    expect(screen.getByRole('option', { name: 'Alex (you)' })).toHaveProperty('selected', true);
  });

  it('should show the picked user', () => {
    // When
    render(<UserPicker users={[ALEX, ROBIN]} picked={2} onPick={vi.fn()} />);

    // Then
    expect(screen.getByRole('option', { name: 'Robin' })).toHaveProperty('selected', true);
  });

  it('should give the id of a picked user', () => {
    // Given
    const onPick = vi.fn();
    render(<UserPicker users={[ALEX, ROBIN]} picked={YOU} onPick={onPick} />);

    // When
    fireEvent.change(picker(), { target: { value: '2' } });

    // Then
    expect(onPick).toHaveBeenCalledWith(2);
  });

  it('should give you when you are picked', () => {
    // Given
    const onPick = vi.fn();
    render(<UserPicker users={[ALEX, ROBIN]} picked={2} onPick={onPick} />);

    // When
    fireEvent.change(picker(), { target: { value: 'you' } });

    // Then
    expect(onPick).toHaveBeenCalledWith('you');
  });

  it('should show the label and your mark in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    render(<UserPicker users={[ALEX, ROBIN]} picked={YOU} onPick={vi.fn()} />);

    // Then
    expect(screen.getByRole('combobox', { name: 'Czyje wpisy' })).toBeInTheDocument();
    expect(optionTexts()).toEqual(['Alex (Ty)', 'Robin']);
  });
});
