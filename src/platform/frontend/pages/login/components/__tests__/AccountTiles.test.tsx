import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AccountTiles } from '../AccountTiles.tsx';
import type { AccountTile } from '../AccountTiles.tsx';

const ART = '/media/partners/partner-05.webp';

const withoutPartner = (username: string): AccountTile => ({
  username,
  art: null,
});

describe('AccountTiles', () => {
  it('should show a button per account with its name and first letter when there are accounts', () => {
    // When
    render(
      <AccountTiles
        accounts={[withoutPartner('Brock'), withoutPartner('Misty')]}
        onPick={vi.fn()}
      />,
    );

    // Then
    const brock = screen.getByRole('button', { name: 'Brock' });
    expect(within(brock).getByText('B')).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(2);
  });

  it('should call onPick with the username when an account is pressed', () => {
    // Given
    const onPick = vi.fn();

    render(
      <AccountTiles
        accounts={[withoutPartner('Brock'), withoutPartner('Misty')]}
        onPick={onPick}
      />,
    );

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Misty' }));

    // Then
    expect(onPick).toHaveBeenCalledWith('Misty');
  });

  it('should explain how to create an account when there are none', () => {
    // When
    const { container } = render(<AccountTiles accounts={[]} onPick={vi.fn()} />);

    // Then
    expect(container).toHaveTextContent('No Trainers yet');
    expect(container.querySelector('code')).toHaveTextContent('npm run users -- create');
  });

  it("should show each account's partner", () => {
    // When
    render(
      <AccountTiles
        accounts={[withoutPartner('Lee'), { username: 'Pat', art: ART }]}
        onPick={vi.fn()}
      />,
    );

    // Then
    const pat = screen.getByRole('button', { name: 'Pat' });
    expect(pat.querySelector('img')).toHaveAttribute('src', ART);
  });

  it('should show the initial without a partner', () => {
    // When
    render(<AccountTiles accounts={[withoutPartner('Lee')]} onPick={vi.fn()} />);

    // Then
    const lee = screen.getByRole('button', { name: 'Lee' });
    expect(within(lee).getByText('L')).toBeInTheDocument();
    expect(lee.querySelector('img')).toBeNull();
  });
});
