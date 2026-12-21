import { fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { PartnerChoice } from '../PartnerChoice.tsx';

const ART = '/media/partners/partner-04.webp';

describe('PartnerChoice', () => {
  it('should show the sprite of its slot', () => {
    // When
    const { container } = render(
      <PartnerChoice slot={4} art={ART} chosen={false} disabled={false} onChoose={vi.fn()} />,
    );

    // Then
    expect(container.querySelector('img')).toHaveAttribute('src', ART);
  });

  it('should choose its slot', () => {
    // Given
    const onChoose = vi.fn();

    render(
      <PartnerChoice slot={4} art={ART} chosen={false} disabled={false} onChoose={onChoose} />,
    );

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Partner 4' }));

    // Then
    expect(onChoose).toHaveBeenCalledWith(4);
  });

  it.each([true, false])('should say whether it is chosen when %o', (chosen) => {
    // When
    render(
      <PartnerChoice slot={4} art={ART} chosen={chosen} disabled={false} onChoose={vi.fn()} />,
    );

    // Then
    expect(screen.getByRole('button', { name: 'Partner 4' })).toHaveAttribute(
      'aria-pressed',
      String(chosen),
    );
  });

  it('should be disabled while a choice is saved', () => {
    // When
    render(<PartnerChoice slot={4} art={ART} chosen={false} disabled onChoose={vi.fn()} />);

    // Then
    expect(screen.getByRole('button', { name: 'Partner 4' })).toBeDisabled();
  });

  it('should be named in Polish', async () => {
    // Given
    await i18next.changeLanguage('pl');

    // When
    render(<PartnerChoice slot={4} art={ART} chosen={false} disabled={false} onChoose={vi.fn()} />);

    // Then
    expect(screen.getByRole('button', { name: 'Partner 4' })).toBeInTheDocument();
  });
});
