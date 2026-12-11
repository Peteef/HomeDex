import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { NEWEST } from '../../../../../shared/__tests__/fixtures.ts';
import { EditableWeightCell } from '../EditableWeightCell.tsx';

const renderCell = (
  onSave: (weightKg: number) => Promise<void> = vi.fn(() => Promise.resolve()),
) => {
  render(
    <table>
      <tbody>
        <tr>
          <EditableWeightCell
            entry={NEWEST}
            blocked={false}
            onSave={onSave}
            onLostSaveFailure={vi.fn()}
          />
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

  it('should keep the input with its error when the weight is 300.1', () => {
    // Given
    const onSave = renderCell();
    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox', { name: 'Weight on Tue, Dec 8, 2026' });

    // When
    fireEvent.change(input, { target: { value: '300.1' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    // Then
    expect(onSave).not.toHaveBeenCalled();
    expect(input).toHaveValue('300.1');
    expect(input).toHaveAccessibleDescription('Enter a weight from 20 to 300 kg.');
  });

  it('should keep the weight when Escape is pressed', () => {
    // Given
    const onSave = renderCell();
    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox', { name: 'Weight on Tue, Dec 8, 2026' });
    fireEvent.change(input, { target: { value: '100' } });

    // When
    fireEvent.keyDown(input, { key: 'Escape' });

    // Then
    expect(onSave).not.toHaveBeenCalled();

    expect(
      screen.getByRole('button', { name: 'Weight on Tue, Dec 8, 2026: 112.4 kg' }),
    ).toHaveFocus();
  });

  it('should save the weight when the input loses the focus', async () => {
    // Given
    const onSave = renderCell();
    fireEvent.click(screen.getByRole('button'));
    const input = screen.getByRole('textbox', { name: 'Weight on Tue, Dec 8, 2026' });
    fireEvent.change(input, { target: { value: '111.5' } });

    // When
    fireEvent.blur(input);

    // Then
    expect(onSave).toHaveBeenCalledWith(111.5);

    await waitFor(() => {
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });
  });
});
