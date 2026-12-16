import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PartnerMark } from '../PartnerMark.tsx';

const markOf = (username: string) => {
  const { container } = render(<PartnerMark username={username} colour={2} src={null} />);
  return container.firstElementChild;
};

describe('PartnerMark', () => {
  it('should show the first letter in upper case', () => {
    // When
    const mark = markOf('jordan');

    // Then
    expect(mark).toHaveTextContent(/^J$/);
  });

  it('should handle an emoji or accented first letter', () => {
    // When
    const accented = markOf('émile');
    const emoji = markOf('👩‍👩‍👧 family');

    // Then
    expect(accented).toHaveTextContent(/^É$/);
    expect(emoji).toHaveTextContent(/^👩‍👩‍👧$/u);
  });

  it("should draw a ring in the user's series colour, hidden from screen readers", () => {
    // When
    const mark = markOf('Alex');

    // Then
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('style', 'border-color: var(--color-dex-series-2);');
  });
});
