import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OLDEST, ROBIN_ENTRY } from '../../../../../shared/__tests__/fixtures.ts';
import { MobileReadOnlyEntryList } from '../MobileReadOnlyEntryList.tsx';

describe('MobileReadOnlyEntryList', () => {
  it('should list the entries in the given order without buttons', () => {
    // When
    render(<MobileReadOnlyEntryList entries={[ROBIN_ENTRY, OLDEST]} />);

    // Then
    const [robins, oldest] = screen.getAllByRole('listitem') as [HTMLElement, HTMLElement];
    expect(within(robins).getByText('Sat, Dec 5, 2026')).toBeInTheDocument();
    expect(within(robins).getByText('64.2 kg')).toBeInTheDocument();
    expect(within(robins).getByText('Morning')).toBeInTheDocument();
    expect(within(oldest).getByText('Tue, Dec 1, 2026')).toBeInTheDocument();
    expect(within(oldest).getByText('112.8 kg')).toBeInTheDocument();

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
