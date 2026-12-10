import { fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it, vi } from 'vitest';
import { UndoNotice } from '../UndoNotice.tsx';
import type { UndoNoticeProps } from '../UndoNotice.tsx';

const noticeProps = (props: Partial<UndoNoticeProps> = {}): UndoNoticeProps => ({
  message: 'Entry deleted.',
  canUndo: true,
  undoing: false,
  onUndo: vi.fn(),
  onPause: vi.fn(),
  onResume: vi.fn(),
  ...props,
});

const renderNotice = (props: Partial<UndoNoticeProps> = {}) => {
  const all = noticeProps(props);
  const view = render(<UndoNotice {...all} />);

  return {
    props: all,
    view,
  };
};

describe('UndoNotice', () => {
  it('should announce the message when it appears', () => {
    // Given
    const { view } = renderNotice({ message: null });
    const status = screen.getByRole('status');

    // When
    view.rerender(<UndoNotice {...noticeProps({ message: 'Entry deleted.' })} />);

    // Then
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toHaveTextContent('Entry deleted.');
  });

  it('should keep the live region when there is no message', () => {
    // When
    renderNotice({ message: null });

    // Then
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('should render into the body when it is inside another element', () => {
    // When
    const { view } = renderNotice();

    // Then
    expect(view.container).toBeEmptyDOMElement();
    expect(screen.getByRole('status').parentElement).toBe(document.body);
  });

  it('should sit above the full phone tab bar on phones and near the bottom on desktops', () => {
    // When
    renderNotice();

    // Then
    expect(screen.getByRole('status')).toHaveClass(
      'bottom-[calc(var(--spacing-tab-bar-full)+1.5rem)]',
      'lg:bottom-6',
    );
  });

  it('should show Undo when undo is possible', () => {
    // Given
    const { props } = renderNotice({ canUndo: true });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    // Then
    expect(props.onUndo).toHaveBeenCalledOnce();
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

  it('should pause when hovered and resume when the pointer leaves', () => {
    // Given
    const { props } = renderNotice({ canUndo: true });
    const undo = screen.getByRole('button', { name: 'Undo' });

    // When
    fireEvent.pointerEnter(undo);

    // Then
    expect(props.onPause).toHaveBeenCalledOnce();
    expect(props.onResume).not.toHaveBeenCalled();

    // When
    fireEvent.pointerLeave(undo);

    // Then
    expect(props.onPause).toHaveBeenCalledOnce();
    expect(props.onResume).toHaveBeenCalledOnce();
  });

  it('should pause when focused and resume when the focus leaves', () => {
    // Given
    const { props } = renderNotice({ canUndo: true });
    const undo = screen.getByRole('button', { name: 'Undo' });

    // When
    fireEvent.focus(undo);

    // Then
    expect(props.onPause).toHaveBeenCalledOnce();
    expect(props.onResume).not.toHaveBeenCalled();

    // When
    fireEvent.blur(undo);

    // Then
    expect(props.onPause).toHaveBeenCalledOnce();
    expect(props.onResume).toHaveBeenCalledOnce();
  });
});
