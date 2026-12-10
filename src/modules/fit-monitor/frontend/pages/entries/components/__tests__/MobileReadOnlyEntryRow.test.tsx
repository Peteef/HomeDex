import { render, screen } from '@testing-library/react';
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
    expect(screen.getByRole('listitem')).toHaveTextContent('Sat, Dec 5, 2026 64.2 kg Morning —');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
