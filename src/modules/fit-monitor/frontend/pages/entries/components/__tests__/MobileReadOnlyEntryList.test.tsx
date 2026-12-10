import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OLDEST, ROBIN_ENTRY } from '../../../../../shared/__tests__/fixtures.ts';
import { MobileReadOnlyEntryList } from '../MobileReadOnlyEntryList.tsx';

describe('MobileReadOnlyEntryList', () => {
  it('should list the entries in the given order without buttons', () => {
    // When
    render(<MobileReadOnlyEntryList entries={[ROBIN_ENTRY, OLDEST]} />);

    // Then
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Sat, Dec 5, 2026 64.2 kg Morning —',
      'Tue, Dec 1, 2026 112.8 kg  —',
    ]);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
