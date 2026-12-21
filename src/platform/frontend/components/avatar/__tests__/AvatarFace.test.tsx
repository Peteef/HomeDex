import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AvatarFace } from '../AvatarFace.tsx';

const ART = '/media/partners/partner-03.webp';

const renderAvatar = (name: string, art: string | null = null): Element => {
  const { container } = render(<AvatarFace name={name} art={art} className="size-16" />);
  const avatar = container.firstElementChild;

  if (!avatar) {
    throw new Error('The avatar did not render');
  }

  return avatar;
};

const colourOf = (avatar: Element): string | undefined =>
  [...avatar.classList].find((name) => name.startsWith('bg-avatar-'));

describe('AvatarFace', () => {
  it.each([
    ['kim', 'K'],
    ['  pat', 'P'],
    ['élise', 'É'],
    ['', '?'],
  ])('should show the initial of %o as %o', (name, initial) => {
    // When / Then
    expect(renderAvatar(name)).toHaveTextContent(initial);
  });

  it('should hide the avatar from screen readers', () => {
    // When / Then
    expect(renderAvatar('Noa')).toHaveAttribute('aria-hidden', 'true');
  });

  it('should give a name the same colour every time, whatever its case', () => {
    // When
    const colour = colourOf(renderAvatar('Noa'));

    // Then
    expect(colour).toBeDefined();
    expect(colourOf(renderAvatar('noa'))).toBe(colour);
  });

  it.each([
    ['Noa', 'bg-avatar-red'],
    ['Pat', 'bg-avatar-blue'],
    ['élise', 'bg-avatar-green'],
    ['Sam', 'bg-avatar-purple'],
    ['Lee', 'bg-avatar-orange'],
    ['Łódź', 'bg-avatar-teal'],
  ])('should give %o the colour %o', (name, colour) => {
    // When / Then
    expect(colourOf(renderAvatar(name))).toBe(colour);
  });

  it('should spread different names over several colours', () => {
    // When
    const colours = new Set(
      ['Lee', 'Pat', 'Sam', 'Kim', 'Noa', 'Ola'].map((name) => colourOf(renderAvatar(name))),
    );

    // Then
    expect(colours.size).toBeGreaterThan(1);
  });

  it('should show the sprite over the initial when given', () => {
    // When
    const avatar = renderAvatar('Lee', ART);

    // Then
    expect(avatar).toHaveTextContent('L');
    expect(avatar.querySelector('img')).toHaveAttribute('src', ART);
  });

  it('should drop the account colour behind a sprite', () => {
    // When / Then
    expect(colourOf(renderAvatar('Lee', ART))).toBeUndefined();
  });

  it('should keep only the initial when the sprite fails to load', () => {
    // Given
    const avatar = renderAvatar('Lee', ART);
    const sprite = avatar.querySelector('img');

    if (!sprite) {
      throw new Error('The sprite did not render');
    }

    // When
    fireEvent.error(sprite);

    // Then
    expect(avatar.querySelector('img')).toBeNull();
    expect(avatar).toHaveTextContent('L');
  });

  it('should take its size from the given classes', () => {
    // When / Then
    expect(renderAvatar('Lee')).toHaveClass('size-16');
  });
});
