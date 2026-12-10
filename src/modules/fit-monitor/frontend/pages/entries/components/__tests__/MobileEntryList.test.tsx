import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NEWEST, OLDEST } from '../../../../../shared/__tests__/fixtures.ts';
import { MobileEntryList } from '../MobileEntryList.tsx';

describe('MobileEntryList', () => {
  it('should list the entries in the given order as buttons', () => {
    // Given
    const onOpen = vi.fn();
    render(<MobileEntryList entries={[NEWEST, OLDEST]} onOpen={onOpen} />);

    // When
    fireEvent.click(screen.getByRole('button', { name: /^Tue, Dec 1, 2026/ }));

    // Then
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Tue, Dec 8, 2026 112.4 kg After the run −0.4 kg',
      'Tue, Dec 1, 2026 112.8 kg  —',
    ]);

    expect(onOpen).toHaveBeenCalledWith(OLDEST);
  });
});
