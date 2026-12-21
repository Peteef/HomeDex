import { fireEvent, render, screen, within } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { PartnerPicker } from '../PartnerPicker.tsx';
import type { PartnerPickerProps } from '../PartnerPicker.tsx';

const artOf = (slot: number): string => `/media/partners/partner-0${String(slot)}.webp`;

const renderPicker = (props: Partial<PartnerPickerProps> = {}) =>
  render(
    <PartnerPicker
      open
      slots={[1, 3, 4]}
      current={null}
      loadFailed={false}
      artOf={artOf}
      saving={false}
      saveFailed={false}
      onRetry={vi.fn()}
      onChoose={vi.fn()}
      onClose={vi.fn()}
      {...props}
    />,
  );

const partners = () => screen.getByRole('group', { name: 'Partners' });

const choiceNames = () =>
  within(partners())
    .getAllByRole('button')
    .map((choice) => choice.getAttribute('aria-label'));

const noPartner = () => screen.getByRole('button', { name: 'No partner' });

describe('PartnerPicker', () => {
  it('should list the given slots with their art', () => {
    // When
    renderPicker();

    // Then
    expect(choiceNames()).toEqual(['Partner 1', 'Partner 3', 'Partner 4']);

    expect(
      within(partners()).getByRole('button', { name: 'Partner 3' }).querySelector('img'),
    ).toHaveAttribute('src', '/media/partners/partner-03.webp');
  });

  it('should mark the current partner', () => {
    // When
    renderPicker({ current: 3 });

    // Then
    expect(screen.getByRole('button', { name: 'Partner 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    expect(noPartner()).toHaveAttribute('aria-pressed', 'false');
  });

  it('should mark No partner when there is no partner', () => {
    // When
    renderPicker({ current: null });

    // Then
    expect(noPartner()).toHaveAttribute('aria-pressed', 'true');
  });

  it('should mark No partner when the current partner has no art', () => {
    // When
    renderPicker({ current: 2 });

    // Then
    expect(noPartner()).toHaveAttribute('aria-pressed', 'true');
  });

  it('should choose a slot', () => {
    // Given
    const onChoose = vi.fn();
    renderPicker({ onChoose });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Partner 4' }));

    // Then
    expect(onChoose).toHaveBeenCalledWith(4);
  });

  it('should clear the partner with No partner', () => {
    // Given
    const onChoose = vi.fn();
    renderPicker({ current: 3, onChoose });

    // When
    fireEvent.click(noPartner());

    // Then
    expect(onChoose).toHaveBeenCalledWith(null);
  });

  it('should show the empty text when there is no partner art', () => {
    // When
    renderPicker({ slots: [] });

    // Then
    expect(screen.getByText('No partner art yet.')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Partners' })).not.toBeInTheDocument();
    expect(noPartner()).toBeInTheDocument();
  });

  it('should say it is loading and press nothing while the slots load', () => {
    // When
    renderPicker({ slots: undefined, current: null });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(noPartner()).toHaveAttribute('aria-pressed', 'false');
  });

  it('should say it is loading and press nothing while your partner loads', () => {
    // When
    renderPicker({ current: undefined });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(screen.queryByRole('group', { name: 'Partners' })).not.toBeInTheDocument();
    expect(noPartner()).toHaveAttribute('aria-pressed', 'false');
  });

  it('should offer a retry and press nothing when the partners failed to load', () => {
    // Given
    const onRetry = vi.fn();
    renderPicker({ current: undefined, loadFailed: true, onRetry });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent("Can't load the partners.");
    expect(noPartner()).toHaveAttribute('aria-pressed', 'false');
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('should disable every choice while a choice is saved', () => {
    // When
    renderPicker({ saving: true });

    // Then
    expect(
      within(partners())
        .getAllByRole('button')
        .every((choice) => choice.hasAttribute('disabled')),
    ).toBe(true);

    expect(noPartner()).toBeDisabled();
  });

  it('should say so when the save failed', () => {
    // When
    renderPicker({ saveFailed: true });

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't save your partner. Try again.");
  });

  it('should close', () => {
    // Given
    const onClose = vi.fn();
    renderPicker({ onClose });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Then
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show nothing when closed', () => {
    // When
    renderPicker({ open: false });

    // Then
    expect(screen.queryByRole('button', { name: 'No partner' })).not.toBeInTheDocument();
  });

  it('should speak Polish', async () => {
    // Given
    await i18next.changeLanguage('pl');

    // When
    renderPicker({ saveFailed: true });

    // Then
    expect(screen.getByRole('heading', { name: 'Wybierz partnera' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Partnerzy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bez partnera' })).toBeInTheDocument();

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nie udało się zapisać partnera. Spróbuj ponownie.',
    );
  });
});
