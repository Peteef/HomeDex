import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProfileMenu } from '../ProfileMenu.tsx';
import type { ProfileMenuProps } from '../ProfileMenu.tsx';

const renderMenu = (props: Partial<ProfileMenuProps> = {}) =>
  render(
    <ProfileMenu
      id="menu"
      username="Lee"
      art={null}
      signingOut={false}
      signOutFailed={false}
      onToggle={vi.fn()}
      onChoosePartner={vi.fn()}
      onSignOut={vi.fn()}
      {...props}
    />,
  );

const menu = (): HTMLElement => screen.getByRole('dialog', { hidden: true });

const toggleEvent = (newState: string): Event =>
  Object.assign(new Event('toggle'), { oldState: '', newState });

describe('ProfileMenu', () => {
  it('should be a popover named after you that the profile button can open', () => {
    // When
    renderMenu();

    // Then
    expect(menu()).toHaveAttribute('id', 'menu');
    expect(menu()).toHaveAttribute('aria-label', 'Lee');
    expect(menu()).toHaveAttribute('popover', 'auto');
  });

  it.each([
    ['open', true],
    ['closed', false],
  ])('should report when it turns %s', (state, open) => {
    // Given
    const onToggle = vi.fn();
    renderMenu({ onToggle });

    // When
    fireEvent(menu(), toggleEvent(state));

    // Then
    expect(onToggle).toHaveBeenCalledWith(open);
  });

  it('should close before it opens the picker', () => {
    // Given
    const hidePopover = vi.spyOn(HTMLElement.prototype, 'hidePopover');

    const onChoosePartner = vi.fn(() => {
      expect(hidePopover).toHaveBeenCalledOnce();
    });

    renderMenu({ onChoosePartner });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Choose your partner', hidden: true }));

    // Then
    expect(onChoosePartner).toHaveBeenCalledOnce();
    expect(hidePopover.mock.contexts).toEqual([menu()]);
  });

  it('should sign out', () => {
    // Given
    const onSignOut = vi.fn();
    renderMenu({ onSignOut });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Sign out', hidden: true }));

    // Then
    expect(onSignOut).toHaveBeenCalledOnce();
  });
});
