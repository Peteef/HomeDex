import { render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { ProfileButton } from '../ProfileButton.tsx';

const ART = '/media/partners/partner-02.webp';

describe('ProfileButton', () => {
  it('should show your partner', () => {
    // When
    render(<ProfileButton username="Lee" art={ART} menuId="menu" expanded={false} />);

    // Then
    const button = screen.getByRole('button', { name: 'Your account' });
    expect(button.querySelector('img')).toHaveAttribute('src', ART);
  });

  it('should show your initial without a partner', () => {
    // When
    render(<ProfileButton username="Lee" art={null} menuId="menu" expanded={false} />);

    // Then
    const button = screen.getByRole('button', { name: 'Your account' });
    expect(button).toHaveTextContent('L');
    expect(button.querySelector('img')).toBeNull();
  });

  it.each([
    ['en', 'Your account'],
    ['pl', 'Twoje konto'],
  ])('should be named in %s', async (language, name) => {
    // Given
    await i18next.changeLanguage(language);

    // When
    render(<ProfileButton username="Lee" art={null} menuId="menu" expanded={false} />);

    // Then
    expect(screen.getByRole('button', { name })).toBeInTheDocument();
  });

  it('should say it opens a popup', () => {
    // When
    render(<ProfileButton username="Lee" art={null} menuId="menu" expanded={false} />);

    // Then
    const button = screen.getByRole('button', { name: 'Your account' });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveAttribute('popovertarget', 'menu');
  });

  it.each([true, false])('should say whether the popup is open when %o', (expanded) => {
    // When
    render(<ProfileButton username="Lee" art={null} menuId="menu" expanded={expanded} />);

    // Then
    expect(screen.getByRole('button', { name: 'Your account' })).toHaveAttribute(
      'aria-expanded',
      String(expanded),
    );
  });
});
