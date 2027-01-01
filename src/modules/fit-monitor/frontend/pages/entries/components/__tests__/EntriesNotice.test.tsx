import { act, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import type { EntryNotice } from '../../../../features/entries/index.ts';
import { EntriesNotice } from '../EntriesNotice.tsx';

const DELETED: EntryNotice = {
  kind: 'deleted',
  entry: { date: '2026-12-08', weightKg: 112.4, note: null },
  listedBefore: 0,
};

const renderNotice = (notice: EntryNotice | null, canUndo = false) => {
  const handlers = { onUndo: vi.fn(), onPause: vi.fn(), onResume: vi.fn() };

  render(<EntriesNotice notice={notice} canUndo={canUndo} undoing={false} {...handlers} />);

  return handlers;
};

describe('EntriesNotice', () => {
  it('should show nothing without a notice', () => {
    // When
    renderNotice(null);

    // Then
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('should name the deleted date and offer to undo', () => {
    // Given
    const { onUndo } = renderNotice(DELETED, true);

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Entry of Tue, Dec 8, 2026 deleted.');
    expect(onUndo).toHaveBeenCalledOnce();
  });

  it('should say the delete failed', () => {
    // When
    renderNotice({ kind: 'deleteFailed' });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent("Couldn't delete the entry. Try again.");
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });

  it('should say the undo failed', () => {
    // When
    renderNotice({ kind: 'undoFailed' });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent("Couldn't restore the entry.");
  });

  it('should name the deleted date in Polish', async () => {
    // Given
    await act(() => i18next.changeLanguage('pl'));

    // When
    renderNotice(DELETED, true);

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Usunięto wpis z dnia wt., 8 gru 2026.');
  });

  it('should say a save failed', () => {
    // When
    renderNotice({ kind: 'saveFailed' });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent("Couldn't save the entry. Try again.");
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });
});
