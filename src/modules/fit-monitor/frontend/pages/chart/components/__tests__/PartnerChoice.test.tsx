import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { PartnerChoice } from '../PartnerChoice.tsx';
import type { PartnerChoiceProps } from '../PartnerChoice.tsx';

const SPRITE = '/media/modules/fit-monitor/partner-03.webp';

const imageIn = (element: Element | null | undefined): HTMLImageElement => {
  const image = element?.querySelector('img');

  if (!image) {
    throw new Error('The image did not render');
  }

  return image;
};

const renderChoice = (props: Partial<PartnerChoiceProps> = {}) => {
  const onChoose = vi.fn();
  const onMissing = vi.fn();

  render(
    <PartnerChoice
      slot={3}
      src={SPRITE}
      chosen={false}
      disabled={false}
      onChoose={onChoose}
      onMissing={onMissing}
      {...props}
    />,
  );

  return {
    onChoose,
    onMissing,
  };
};

describe('PartnerChoice', () => {
  it('should show the sprite in a button named after its slot', () => {
    // When
    renderChoice();

    // Then
    const button = screen.getByRole('button', { name: 'Partner 3' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button.querySelector('img')).toHaveAttribute('src', SPRITE);
  });

  it('should be pressed when it is the current partner', () => {
    // When
    renderChoice({ chosen: true });

    // Then
    expect(screen.getByRole('button', { name: 'Partner 3' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('should choose its slot when clicked', () => {
    // Given
    const { onChoose } = renderChoice();

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Partner 3' }));

    // Then
    expect(onChoose).toHaveBeenCalledWith(3);
  });

  it('should report its slot as missing when the sprite fails to load', () => {
    // Given
    const { onMissing } = renderChoice();

    // When
    fireEvent.error(imageIn(screen.getByRole('button', { name: 'Partner 3' })));

    // Then
    expect(onMissing).toHaveBeenCalledWith(3);
  });

  it('should be disabled while a choice is saved', () => {
    // When
    renderChoice({ disabled: true });

    // Then
    expect(screen.getByRole('button', { name: 'Partner 3' })).toBeDisabled();
  });

  it('should be named in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderChoice();

    // Then
    expect(screen.getByRole('button', { name: 'Partner 3' })).toBeInTheDocument();
  });
});
