import { render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { NoPartnerArt } from '../NoPartnerArt.tsx';

describe('NoPartnerArt', () => {
  it.each([
    ['en', 'No partner art yet.'],
    ['pl', 'Brak grafik partnerów.'],
  ])('should say there is no partner art in %s', async (language, message) => {
    // Given
    await i18next.changeLanguage(language);

    // When
    render(<NoPartnerArt />);

    // Then
    expect(screen.getByText(message)).toBeInTheDocument();
  });
});
