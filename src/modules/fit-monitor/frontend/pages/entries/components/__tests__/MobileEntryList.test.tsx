import { fireEvent, render, screen, within } from '@testing-library/react';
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
    const [newest, oldest] = screen.getAllByRole('listitem') as [HTMLElement, HTMLElement];
    expect(within(newest).getByText('Tue, Dec 8, 2026')).toBeInTheDocument();
    expect(within(newest).getByText('112.4 kg')).toBeInTheDocument();
    expect(within(newest).getByText('After the run')).toBeInTheDocument();
    expect(within(newest).getByText('−0.4 kg')).toBeInTheDocument();
    expect(within(oldest).getByText('Tue, Dec 1, 2026')).toBeInTheDocument();
    expect(within(oldest).getByText('112.8 kg')).toBeInTheDocument();
    expect(within(oldest).getByText('—')).toBeInTheDocument();

    expect(onOpen).toHaveBeenCalledWith(OLDEST);
  });
});
