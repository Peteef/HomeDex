import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { readWeight } from '../../../../features/entries/index.ts';
import { EditableCell } from '../EditableCell.tsx';

const LABEL = 'Weight on Tue, Dec 8, 2026';

const renderCell = (
  onSave: (weightKg: number) => Promise<void> = vi.fn(() => Promise.resolve()),
  blocked = false,
) => {
  render(
    <EditableCell
      label={LABEL}
      shown="112.4 kg"
      initialText="112.4"
      inputMode="decimal"
      read={readWeight}
      blocked={blocked}
      onSave={onSave}
      onLostSaveFailure={vi.fn()}
    />,
  );

  return onSave;
};

const cellButton = () => screen.getByRole('button', { name: `${LABEL}: 112.4 kg` });
const input = () => screen.getByRole('textbox', { name: LABEL });

const startEditing = (text: string) => {
  fireEvent.click(cellButton());
  fireEvent.change(input(), { target: { value: text } });
};

describe('EditableCell', () => {
  it('should show the value in a button named with its label', () => {
    // When
    renderCell();

    // Then
    expect(cellButton()).toHaveTextContent('112.4 kg');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('should turn into a focused input with the text when clicked', () => {
    // Given
    renderCell();

    // When
    fireEvent.click(cellButton());

    // Then
    expect(input()).toHaveValue('112.4');
    expect(input()).toHaveFocus();
    expect(input()).toHaveAttribute('inputmode', 'decimal');
  });

  it('should save when Enter is pressed and give the focus back to the button', async () => {
    // Given
    const onSave = renderCell();
    startEditing('111,9');

    // When
    fireEvent.keyDown(input(), { key: 'Enter' });

    // Then
    expect(onSave).toHaveBeenCalledWith(111.9);

    await waitFor(() => {
      expect(cellButton()).toHaveFocus();
    });
  });

  it('should save when the input loses the focus', async () => {
    // Given
    const onSave = renderCell();
    startEditing('111.9');

    // When
    fireEvent.blur(input());

    // Then
    expect(onSave).toHaveBeenCalledWith(111.9);

    await waitFor(() => {
      expect(cellButton()).toBeInTheDocument();
    });

    expect(cellButton()).not.toHaveFocus();
  });

  it('should cancel when Escape is pressed and give the focus back to the button', () => {
    // Given
    const onSave = renderCell();
    startEditing('111.9');

    // When
    fireEvent.keyDown(input(), { key: 'Escape' });

    // Then
    expect(onSave).not.toHaveBeenCalled();
    expect(cellButton()).toHaveFocus();
  });

  it('should keep the input with its error when the value is invalid', () => {
    // Given
    const onSave = renderCell();
    startEditing('1000');

    // When
    fireEvent.keyDown(input(), { key: 'Enter' });

    // Then
    expect(onSave).not.toHaveBeenCalled();
    expect(input()).toHaveValue('1000');
    expect(input()).toHaveAccessibleDescription('Enter a weight from 20 to 300 kg.');
  });

  it('should keep the input with the failure when the save fails', async () => {
    // Given
    renderCell(() => Promise.reject(new Error('fake')));
    startEditing('111.9');

    // When
    fireEvent.keyDown(input(), { key: 'Enter' });

    // Then
    await waitFor(() => {
      expect(input()).toHaveAccessibleDescription("Couldn't save the entry. Try again.");
    });

    expect(input()).toHaveValue('111.9');
  });

  it('should keep the input read-only while it saves', () => {
    // Given
    renderCell(() => new Promise<void>(vi.fn()));
    startEditing('111.9');

    // When
    fireEvent.keyDown(input(), { key: 'Enter' });

    // Then
    expect(input()).toHaveAttribute('readonly');
    expect(input()).toHaveAttribute('aria-busy', 'true');
  });

  it('should keep saving when Escape is pressed during the save', () => {
    // Given
    renderCell(() => new Promise<void>(vi.fn()));
    startEditing('111.9');
    fireEvent.keyDown(input(), { key: 'Enter' });

    // When
    fireEvent.keyDown(input(), { key: 'Escape' });

    // Then
    expect(input()).toHaveValue('111.9');
    expect(input()).toHaveAttribute('aria-busy', 'true');
  });

  it('should not open while the row saves', () => {
    // Given
    renderCell(vi.fn(), true);

    // When
    fireEvent.click(cellButton());

    // Then
    expect(cellButton()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('should not take the focus back when the input loses the focus after a refused Enter and a change', async () => {
    // Given
    renderCell();
    startEditing('1000');
    fireEvent.keyDown(input(), { key: 'Enter' });
    fireEvent.change(input(), { target: { value: '111.9' } });

    // When
    fireEvent.blur(input());

    // Then
    await waitFor(() => {
      expect(cellButton()).toBeInTheDocument();
    });

    expect(cellButton()).not.toHaveFocus();
  });
});
