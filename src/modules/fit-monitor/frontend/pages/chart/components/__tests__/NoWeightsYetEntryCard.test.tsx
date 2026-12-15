import { act, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { SAM } from '../../../../../shared/__tests__/fixtures.ts';
import { NoWeightsYetEntryCard } from '../NoWeightsYetEntryCard.tsx';

describe('NoWeightsYetEntryCard', () => {
  it('should say there are no weights yet, without a last weigh-in', () => {
    // When
    render(<NoWeightsYetEntryCard dexNo={2} user={SAM} partner={<span>Partner</span>} />);

    // Then
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^Sam$/);
    expect(screen.getByText('No. 002')).toBeInTheDocument();
    expect(screen.getByText('Partner')).toBeInTheDocument();
    expect(screen.getByText('No weights yet')).toBeInTheDocument();
    expect(screen.queryByRole('term')).not.toBeInTheDocument();
  });

  it('should say it in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    render(<NoWeightsYetEntryCard dexNo={1} user={SAM} partner={null} />);

    // Then
    expect(screen.getByText('Nie ma jeszcze żadnej wagi')).toBeInTheDocument();
  });
});
