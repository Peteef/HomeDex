import { act, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { ALEX, ROBIN } from '../../../../../shared/__tests__/fixtures.ts';
import { EntryCardHeader } from '../EntryCardHeader.tsx';

describe('EntryCardHeader', () => {
  it('should show the username as a heading and the Dex number', () => {
    // When
    render(<EntryCardHeader dexNo={2} user={ROBIN} partner={null} />);

    // Then
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^Robin$/);
    expect(screen.getByText('No. 002')).toBeInTheDocument();
  });

  it('should mark your own card', () => {
    // When
    render(<EntryCardHeader dexNo={1} user={ALEX} partner={null} />);

    // Then
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^AlexYou$/);
  });

  it('should render what the partner slot and the children get', () => {
    // When
    render(
      <EntryCardHeader dexNo={1} user={ALEX} partner={<span>Partner</span>}>
        <span>Latest weight</span>
      </EntryCardHeader>,
    );

    // Then
    expect(screen.getByText('Partner')).toBeInTheDocument();
    expect(screen.getByText('Latest weight')).toBeInTheDocument();
  });

  it('should say it in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    render(<EntryCardHeader dexNo={1} user={ALEX} partner={null} />);

    // Then
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(/^AlexTy$/);
    expect(screen.getByText('Nr 001')).toBeInTheDocument();
  });
});
