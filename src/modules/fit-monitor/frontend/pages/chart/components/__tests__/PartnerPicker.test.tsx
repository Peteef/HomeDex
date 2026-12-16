import { act, fireEvent, render, screen, within } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { PartnerPicker } from '../PartnerPicker.tsx';
import type { PartnerPickerProps } from '../PartnerPicker.tsx';

const artOf = (slot: number) => `/media/modules/fit-monitor/partner-${String(slot)}.webp`;

const imageIn = (element: Element | null | undefined): HTMLImageElement => {
  const image = element?.querySelector('img');

  if (!image) {
    throw new Error('The image did not render');
  }

  return image;
};

const renderPicker = (props: Partial<PartnerPickerProps> = {}) => {
  const onChoose = vi.fn();
  const onClose = vi.fn();

  render(
    <PartnerPicker
      current={null}
      artOf={artOf}
      saving={false}
      saveFailed={false}
      onChoose={onChoose}
      onClose={onClose}
      {...props}
    />,
  );

  return {
    onChoose,
    onClose,
  };
};

const choiceNames = () =>
  within(screen.getByRole('group', { name: 'Partners' }))
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'));

const failToLoad = (slot: number) => {
  fireEvent.error(imageIn(screen.getByRole('button', { name: `Partner ${String(slot)}` })));
};

describe('PartnerPicker', () => {
  it('should offer all twelve slots in a dialog until their images fail', () => {
    // When
    renderPicker();

    // Then
    expect(screen.getByRole('dialog', { name: 'Choose your partner' })).toBeInTheDocument();
    expect(choiceNames()).toHaveLength(12);

    expect(screen.getByRole('button', { name: 'Partner 7' }).querySelector('img')).toHaveAttribute(
      'src',
      '/media/modules/fit-monitor/partner-7.webp',
    );
  });

  it('should list only the slots whose image loads', () => {
    // Given
    renderPicker();

    // When
    [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].forEach(failToLoad);

    // Then
    expect(choiceNames()).toEqual(['Partner 1', 'Partner 2']);
  });

  it('should mark the current partner', () => {
    // When
    renderPicker({ current: 2 });

    // Then
    expect(screen.getByRole('button', { name: 'Partner 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    expect(screen.getByRole('button', { name: 'Partner 1' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    expect(screen.getByRole('button', { name: 'No partner' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('should mark No partner when there is no partner', () => {
    // When
    renderPicker({ current: null });

    // Then
    expect(screen.getByRole('button', { name: 'No partner' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('should choose a partner when one is clicked', () => {
    // Given
    const { onChoose } = renderPicker();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Partner 4' }));

    // Then
    expect(onChoose).toHaveBeenCalledWith(4);
  });

  it('should clear the partner with No partner', () => {
    // Given
    const { onChoose } = renderPicker({ current: 4 });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'No partner' }));

    // Then
    expect(onChoose).toHaveBeenCalledWith(null);
  });

  it('should show the empty text when no image loads', () => {
    // Given
    renderPicker();

    // When
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].forEach(failToLoad);

    // Then
    expect(screen.queryByRole('group', { name: 'Partners' })).not.toBeInTheDocument();
    expect(screen.getByText('No partner art yet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'No partner' })).toBeInTheDocument();
  });

  it('should disable every choice while a choice is saved', () => {
    // When
    renderPicker({ saving: true });

    // Then
    expect(screen.getByRole('button', { name: 'Partner 1' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'No partner' })).toBeDisabled();
  });

  it('should say so when the save failed', () => {
    // When
    renderPicker({ saveFailed: true });

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't save your partner. Try again.");
  });

  it('should close when the close button is clicked', () => {
    // Given
    const { onClose } = renderPicker();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Then
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should be in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderPicker({ saveFailed: true });

    // Then
    expect(screen.getByRole('dialog', { name: 'Wybierz partnera' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Partnerzy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bez partnera' })).toBeInTheDocument();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nie udało się zapisać partnera. Spróbuj ponownie.',
    );
  });
});
