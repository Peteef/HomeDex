import { fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { ProfileCard } from '../ProfileCard.tsx';
import type { ProfileCardProps } from '../ProfileCard.tsx';

const ART = '/media/partners/partner-02.webp';

const renderCard = (props: Partial<ProfileCardProps> = {}) =>
  render(
    <ProfileCard
      username="Lee"
      art={ART}
      signingOut={false}
      signOutFailed={false}
      onChoosePartner={vi.fn()}
      onSignOut={vi.fn()}
      {...props}
    />,
  );

describe('ProfileCard', () => {
  it('should show your username', () => {
    // When
    renderCard();

    // Then
    expect(screen.getByText('Lee')).toBeInTheDocument();
  });

  it('should show your partner on the button that opens the picker', () => {
    // When
    renderCard();

    // Then
    const button = screen.getByRole('button', { name: 'Choose your partner' });
    expect(button.querySelector('img')).toHaveAttribute('src', ART);
  });

  it('should open the picker from the avatar button', () => {
    // Given
    const onChoosePartner = vi.fn();
    renderCard({ onChoosePartner });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Choose your partner' }));

    // Then
    expect(onChoosePartner).toHaveBeenCalledOnce();
  });

  it('should sign out', () => {
    // Given
    const onSignOut = vi.fn();
    renderCard({ onSignOut });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    // Then
    expect(onSignOut).toHaveBeenCalledOnce();
  });

  it('should disable Sign out while signing out', () => {
    // When
    renderCard({ signingOut: true });

    // Then
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeDisabled();
  });

  it.each([
    ['en', 'Choose your partner', 'Sign out'],
    ['pl', 'Wybierz partnera', 'Wyloguj się'],
  ])('should name its buttons in %s', async (language, choosePartner, signOut) => {
    // Given
    await i18next.changeLanguage(language);

    // When
    renderCard();

    // Then
    expect(screen.getByRole('button', { name: choosePartner })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: signOut })).toBeInTheDocument();
  });

  it('should show no alert while signing out works', () => {
    // When
    renderCard();

    // Then
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['en', "Couldn't sign out. Try again."],
    ['pl', 'Nie udało się wylogować. Spróbuj ponownie.'],
  ])('should say so in %s when signing out failed', async (language, message) => {
    // Given
    await i18next.changeLanguage(language);

    // When
    renderCard({ signOutFailed: true });

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });
});
