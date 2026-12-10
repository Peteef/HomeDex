import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { AddWeightDialog } from '../AddWeightDialog.tsx';
import type { AddWeightDialogProps } from '../AddWeightDialog.tsx';

const renderDialog = (props: Partial<AddWeightDialogProps> = {}) => {
  const handlers = {
    onChange: vi.fn(),
    onRetryDateCheck: vi.fn(),
    onSave: vi.fn(),
    onClose: vi.fn(),
  };

  render(
    <AddWeightDialog
      open
      values={{ date: '2026-12-08', weight: '', note: '' }}
      errors={{}}
      dateLimits={{ max: '2026-12-08' }}
      dateCheck="done"
      replacedWeight={null}
      saving={false}
      {...handlers}
      {...props}
    />,
  );

  return handlers;
};

const dialog = (name = 'Add weight') => screen.getByRole('dialog', { name });

describe('AddWeightDialog', () => {
  it('should show the date up to today, the weight and the note', () => {
    // When
    renderDialog();

    // Then
    const date = screen.getByLabelText('Date');
    expect(dialog()).toBeInTheDocument();
    expect(date).toHaveAttribute('type', 'date');
    expect(date).toHaveValue('2026-12-08');
    expect(date).toHaveAttribute('max', '2026-12-08');
    expect(screen.getByRole('textbox', { name: 'Weight' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Note (optional)' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('should show nothing while closed', () => {
    // When
    renderDialog({ open: false });

    // Then
    expect(screen.queryByLabelText('Date')).not.toBeInTheDocument();
  });

  it('should report a changed date', () => {
    // Given
    const { onChange } = renderDialog();

    // When
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-12-01' } });

    // Then
    expect(onChange).toHaveBeenCalledWith('date', '2026-12-01');
  });

  it('should report a changed weight', () => {
    // Given
    const { onChange } = renderDialog();

    // When
    fireEvent.change(screen.getByRole('textbox', { name: 'Weight' }), {
      target: { value: '80' },
    });

    // Then
    expect(onChange).toHaveBeenCalledWith('weight', '80');
  });

  it('should warn that saving replaces the weight of that date', () => {
    // When
    renderDialog({ replacedWeight: '112.4 kg' });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent(
      'You already have 112.4 kg on this date. Saving replaces it.',
    );
  });

  it('should save when Save is pressed', () => {
    // Given
    const { onSave } = renderDialog();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    // Then
    expect(onSave).toHaveBeenCalledOnce();
  });

  it('should show that it saves and refuse a second save meanwhile', () => {
    // When
    renderDialog({ saving: true });

    // Then
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  });

  it('should close when the close button is pressed', () => {
    // Given
    const { onClose } = renderDialog();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Then
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show each error next to its field and the failed save', () => {
    // When
    renderDialog({
      errors: { date: 'dateInFuture', weight: 'weightInvalid', save: 'saveFailed' },
    });

    // Then
    expect(screen.getByLabelText('Date')).toHaveAccessibleDescription(
      "The date can't be after today.",
    );

    expect(screen.getByRole('textbox', { name: 'Weight' })).toHaveAccessibleDescription(
      'Enter a weight such as 72.5.',
    );

    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      "The date can't be after today.",
      'Enter a weight such as 72.5.',
      "Couldn't save the entry. Try again.",
    ]);
  });

  it('should show the dialog, the warning and the errors in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderDialog({
      replacedWeight: '112,4 kg',
      errors: { date: 'dateInvalid', save: 'saveFailed' },
    });

    // Then
    expect(dialog('Dodaj wagę')).toBeInTheDocument();

    expect(screen.getByRole('status')).toHaveTextContent(
      'Masz już wagę 112,4 kg z tego dnia. Zapisanie ją zastąpi.',
    );

    expect(screen.getByLabelText('Data')).toHaveAccessibleDescription('Wybierz datę.');
    expect(screen.getByText('Nie udało się zapisać wpisu. Spróbuj ponownie.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zapisz' })).toBeInTheDocument();
  });

  it('should refuse a save and a date while your entries load', () => {
    // When
    renderDialog({ dateCheck: 'pending' });

    // Then
    expect(screen.getByLabelText('Date')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('should say the date cannot be checked and try again when your entries fail to load', () => {
    // Given
    const { onRetryDateCheck } = renderDialog({ dateCheck: 'failed', dateLimits: {} });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't check this date.");
    expect(screen.getByLabelText('Date')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(onRetryDateCheck).toHaveBeenCalledOnce();
  });

  it('should say the date cannot be checked in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderDialog({ dateCheck: 'failed' });

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się sprawdzić tej daty.');
  });
});
