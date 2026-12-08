import { fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { UndoNotice } from '../UndoNotice.tsx';
import type { UndoNoticeProps } from '../UndoNotice.tsx';

const renderNotice = (props: Partial<UndoNoticeProps> = {}) => {
  const all: UndoNoticeProps = {
    message: 'Entry deleted.',
    canUndo: true,
    undoing: false,
    onUndo: vi.fn(),
    onPause: vi.fn(),
    onResume: vi.fn(),
    ...props,
  };

  render(<UndoNotice {...all} />);

  return all;
};

describe('UndoNotice', () => {
  it('should announce the message when it appears', () => {
    // When
    renderNotice({ message: 'Entry deleted.' });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Entry deleted.');
  });

  it('should keep the live region when there is no message', () => {
    // When
    renderNotice({ message: null });

    // Then
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('should show Undo when undo is possible', () => {
    // Given
    const { onUndo } = renderNotice({ canUndo: true });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    // Then
    expect(onUndo).toHaveBeenCalledOnce();
  });

  it('should show Undo in Polish when the language is Polish', async () => {
    // Given
    await i18next.changeLanguage('pl');

    // When
    renderNotice({ canUndo: true });

    // Then
    expect(screen.getByRole('button', { name: 'Cofnij' })).toBeInTheDocument();
  });

  it('should leave out Undo when it is not', () => {
    // When
    renderNotice({ message: 'Someone else already did it.', canUndo: false });

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Someone else already did it.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should disable Undo while undoing', () => {
    // When
    renderNotice({ canUndo: true, undoing: true });

    // Then
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
  });

  it('should pause when hovered or focused and resume when left', () => {
    // Given
    const { onPause, onResume } = renderNotice({ canUndo: true });
    const undo = screen.getByRole('button', { name: 'Undo' });

    // When
    fireEvent.pointerEnter(undo);
    fireEvent.pointerLeave(undo);
    fireEvent.focus(undo);
    fireEvent.blur(undo);

    // Then
    expect(onPause).toHaveBeenCalledTimes(2);
    expect(onResume).toHaveBeenCalledTimes(2);
  });
});
