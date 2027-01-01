import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ROBIN_ENTRY } from '../../../../../shared/__tests__/fixtures.ts';
import { MobileReadOnlyEntryRow } from '../MobileReadOnlyEntryRow.tsx';

describe('MobileReadOnlyEntryRow', () => {
  it('should show the entry without a button', () => {
    // When
    render(
      <ul>
        <MobileReadOnlyEntryRow entry={ROBIN_ENTRY} />
      </ul>,
    );

    // Then
    const row = screen.getByRole('listitem');
    expect(within(row).getByText('Sat, Dec 5, 2026')).toBeInTheDocument();
    expect(within(row).getByText('64.2 kg')).toBeInTheDocument();
    expect(within(row).getByText('Morning')).toBeInTheDocument();
    expect(within(row).getByText('—')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
