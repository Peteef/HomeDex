import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { NEWEST } from '../../../../../shared/__tests__/fixtures.ts';
import { EditableWeightCell } from '../EditableWeightCell.tsx';

const renderCell = (onSave = vi.fn(() => Promise.resolve())) => {
  render(
    <table>
      <tbody>
        <tr>
          <EditableWeightCell entry={NEWEST} onSave={onSave} />
        </tr>
      </tbody>
    </table>,
  );

  return onSave;
};

describe('EditableWeightCell', () => {
  it('should show the weight in a button named with the date', () => {
    // When
    renderCell();

    // Then
    expect(
      screen.getByRole('button', { name: 'Weight on Tue, Dec 8, 2026: 112.4 kg' }),
    ).toBeInTheDocument();
  });

  it('should edit the weight as a number and save it', () => {
    // Given
    const onSave = renderCell();
    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox', { name: 'Weight on Tue, Dec 8, 2026' });

    // When
    fireEvent.change(input, { target: { value: '112' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    // Then
    expect(onSave).toHaveBeenCalledWith(112);
  });

  it('should show the weight with a decimal comma in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));
    renderCell();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Waga z dnia wt., 8 gru 2026: 112,4 kg' }));

    // Then
    expect(screen.getByRole('textbox', { name: 'Waga z dnia wt., 8 gru 2026' })).toHaveValue(
      '112,4',
    );
  });
});
