import { act, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { NoPartnerArt } from '../NoPartnerArt.tsx';

describe('NoPartnerArt', () => {
  it('should say there is no partner art yet', () => {
    // When
    render(<NoPartnerArt />);

    // Then
    expect(screen.getByText('No partner art yet.')).toBeInTheDocument();
  });

  it('should say it in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    render(<NoPartnerArt />);

    // Then
    expect(screen.getByText('Brak grafik partnerów.')).toBeInTheDocument();
  });
});
