import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AccountPicker } from '../AccountPicker.tsx';
import type { AccountPickerProps } from '../AccountPicker.tsx';

const renderPicker = (props: Partial<AccountPickerProps> = {}) =>
  render(
    <AccountPicker
      accounts={[
        { username: 'Kim', art: null },
        { username: 'Noa', art: null },
      ]}
      failed={false}
      onRetry={vi.fn()}
      onPick={vi.fn()}
      {...props}
    />,
  );

describe('AccountPicker', () => {
  it('should ask who is there when the picker opens', () => {
    // When
    renderPicker();

    // Then
    expect(
      screen.getByRole('heading', { level: 1, name: "Who's there, Trainer?" }),
    ).toBeInTheDocument();
  });

  it('should show the loading status when the accounts are not loaded yet', () => {
    // When
    renderPicker({ accounts: undefined });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  });

  it('should show the accounts when they are loaded', () => {
    // When
    renderPicker();

    // Then
    expect(screen.getByRole('button', { name: 'Kim' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Noa' })).toBeInTheDocument();
  });

  it('should explain the failure when loading failed', () => {
    // When
    renderPicker({ accounts: undefined, failed: true });

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent("Can't load the Trainers.");
  });

  it('should call onRetry when Try again is pressed after loading failed', () => {
    // Given
    const onRetry = vi.fn();
    renderPicker({ accounts: undefined, failed: true, onRetry });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    // Then
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("should show each account's partner", () => {
    // When
    renderPicker({
      accounts: [
        { username: 'Lee', art: null },
        { username: 'Pat', art: '/media/partners/partner-05.webp' },
      ],
    });

    // Then
    expect(screen.getByRole('button', { name: 'Pat' }).querySelector('img')).toHaveAttribute(
      'src',
      '/media/partners/partner-05.webp',
    );
  });

  it('should show the initial without a partner', () => {
    // When
    renderPicker({
      accounts: [
        { username: 'Lee', art: null },
        { username: 'Pat', art: '/media/partners/partner-05.webp' },
      ],
    });

    // Then
    const lee = screen.getByRole('button', { name: 'Lee' });
    expect(lee).toHaveTextContent('L');
    expect(lee.querySelector('img')).toBeNull();
  });
});
