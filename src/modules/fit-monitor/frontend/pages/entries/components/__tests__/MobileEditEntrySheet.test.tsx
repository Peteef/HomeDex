import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { MobileEditEntrySheet } from '../MobileEditEntrySheet.tsx';
import type { MobileEditEntrySheetProps } from '../MobileEditEntrySheet.tsx';

const renderSheet = (props: Partial<MobileEditEntrySheetProps> = {}) => {
  const handlers = { onChange: vi.fn(), onSave: vi.fn(), onDelete: vi.fn(), onClose: vi.fn() };

  render(
    <MobileEditEntrySheet
      date="2026-12-08"
      values={{ weight: '112.4', note: 'After the run' }}
      errors={{}}
      saving={false}
      {...handlers}
      {...props}
    />,
  );

  return handlers;
};

const sheet = () => screen.getByRole('dialog', { name: 'Edit entry' });

describe('MobileEditEntrySheet', () => {
  it('should show the date as text and the weight and the note as fields', () => {
    // When
    renderSheet();

    // Then
    expect(sheet()).toHaveTextContent('Tue, Dec 8, 2026');
    expect(screen.getByRole('textbox', { name: 'Weight' })).toHaveValue('112.4');
    expect(screen.getByRole('textbox', { name: 'Note (optional)' })).toHaveValue('After the run');
    expect(screen.queryByLabelText('Date')).not.toBeInTheDocument();
  });

  it('should report a changed weight', () => {
    // Given
    const { onChange } = renderSheet();

    // When
    fireEvent.change(screen.getByRole('textbox', { name: 'Weight' }), {
      target: { value: '112' },
    });

    // Then
    expect(onChange).toHaveBeenCalledWith('weight', '112');
  });

  it('should save when Save is pressed', () => {
    // Given
    const { onSave, onDelete } = renderSheet();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    // Then
    expect(onSave).toHaveBeenCalledOnce();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('should delete when Delete is pressed', () => {
    // Given
    const { onSave, onDelete } = renderSheet();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    // Then
    expect(onDelete).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('should close when the close button is pressed', () => {
    // Given
    const { onClose } = renderSheet();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Then
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show that it saves and refuse a second save or a delete meanwhile', () => {
    // When
    renderSheet({ saving: true });

    // Then
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
  });

  it('should show the errors and the failed save', () => {
    // When
    renderSheet({ errors: { weight: 'weightOutOfRange', save: 'saveFailed' } });

    // Then
    expect(screen.getByRole('textbox', { name: 'Weight' })).toHaveAccessibleDescription(
      'Enter a weight from 20 to 300 kg.',
    );

    expect(screen.getByText("Couldn't save the entry. Try again.")).toHaveAttribute(
      'role',
      'alert',
    );
  });

  it('should show the sheet in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderSheet({ values: { weight: '112,4', note: '' } });

    // Then
    expect(screen.getByRole('dialog', { name: 'Edytuj wpis' })).toHaveTextContent(
      'wt., 8 gru 2026',
    );

    expect(screen.getByRole('button', { name: 'Zapisz' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Usuń' })).toBeInTheDocument();
  });
});
