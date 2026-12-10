import { fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { IconPicker } from '../IconPicker.tsx';

describe('IconPicker', () => {
  it('should offer every icon by name and check the current one', () => {
    // When
    render(<IconPicker value="wallet" onChange={vi.fn()} />);

    // Then
    expect(screen.getAllByRole('radio')).toHaveLength(22);
    expect(screen.getByRole('radio', { name: 'Wallet' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Cart' })).not.toBeChecked();
  });

  it('should label the weight icon in English when the language is English', () => {
    // When
    render(<IconPicker value="wallet" onChange={vi.fn()} />);

    // Then
    expect(screen.getByRole('radio', { name: 'Weight' })).toBeInTheDocument();
  });

  it('should label the weight icon in Polish when the language is Polish', async () => {
    // Given
    await i18next.changeLanguage('pl');

    // When
    render(<IconPicker value="wallet" onChange={vi.fn()} />);

    // Then
    expect(screen.getByRole('radio', { name: 'Ciężarek' })).toBeInTheDocument();
  });

  it.each(['en', 'pl'])(
    'should give every icon a distinct label when the language is %s',
    async (language) => {
      // Given
      await i18next.changeLanguage(language);

      // When
      render(<IconPicker value="wallet" onChange={vi.fn()} />);

      // Then
      const labels = screen
        .getAllByRole('radio')
        .map((radio) => radio.closest('label')?.textContent);

      expect(new Set(labels).size).toBe(22);
    },
  );

  it('should report the picked icon', () => {
    // Given
    const onChange = vi.fn();
    render(<IconPicker value="wallet" onChange={onChange} />);

    // When
    fireEvent.click(screen.getByRole('radio', { name: 'Cart' }));

    // Then
    expect(onChange).toHaveBeenCalledWith('cart');
  });
});
