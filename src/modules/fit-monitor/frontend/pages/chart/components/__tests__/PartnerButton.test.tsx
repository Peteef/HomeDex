import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { PartnerButton } from '../PartnerButton.tsx';

const SPRITE = '/media/modules/fit-monitor/partner-03.webp';

describe('PartnerButton', () => {
  it('should open the picker when pressed', () => {
    // Given
    const onPress = vi.fn();
    render(<PartnerButton username="Alex" colour={1} src={SPRITE} onPress={onPress} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Choose your partner' }));

    // Then
    expect(onPress).toHaveBeenCalledOnce();
  });

  it('should show the partner mark inside the button', () => {
    // When
    render(<PartnerButton username="Alex" colour={1} src={SPRITE} onPress={vi.fn()} />);

    // Then
    const button = screen.getByRole('button', { name: 'Choose your partner' });
    expect(button).toHaveTextContent(/^A$/);
    expect(button.querySelector('img')).toHaveAttribute('src', SPRITE);
  });

  it('should be named in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    render(<PartnerButton username="Alex" colour={1} src={null} onPress={vi.fn()} />);

    // Then
    expect(screen.getByRole('button', { name: 'Wybierz partnera' })).toBeInTheDocument();
  });
});
