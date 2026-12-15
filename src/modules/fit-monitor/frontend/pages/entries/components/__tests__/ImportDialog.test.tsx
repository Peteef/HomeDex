import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ImportDialog } from '../ImportDialog.tsx';
import type { ImportDialogProps, ImportStep } from '../ImportDialog.tsx';

const PREVIEW: ImportStep = {
  name: 'preview',
  reading: {
    rows: [{ date: '2026-12-01', weightKg: 112.8, note: null }],
    counts: { added: 1, replaced: 0, unchanged: 0 },
    errors: [],
  },
};

const renderDialog = (props: Partial<ImportDialogProps> = {}) => {
  const handlers = { onChoose: vi.fn(), onImport: vi.fn(), onClose: vi.fn() };

  render(
    <ImportDialog
      step={{ name: 'choose', refusal: null }}
      saving={false}
      saveFailed={false}
      {...handlers}
      {...props}
    />,
  );

  return handlers;
};

const dialog = () => screen.getByRole('dialog', { name: 'Import CSV' });

describe('ImportDialog', () => {
  it('should offer the file field first', () => {
    // When
    renderDialog();

    // Then
    expect(dialog()).toContainElement(screen.getByLabelText('Choose a CSV file'));
  });

  it('should show the refusal with the file field', () => {
    // When
    renderDialog({ step: { name: 'choose', refusal: 'tooLarge' } });

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent('The file is larger than 1 MB.');
  });

  it('should show the preview and import from it', () => {
    // Given
    const { onImport } = renderDialog({ step: PREVIEW });

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Import' }));

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('1 new');
    expect(screen.queryByLabelText('Choose a CSV file')).not.toBeInTheDocument();
    expect(onImport).toHaveBeenCalledOnce();
  });

  it('should pass a failed save to the preview', () => {
    // When
    renderDialog({ step: PREVIEW, saveFailed: true });

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't import. Try again.");
  });

  it('should show the result and close from its Close button', () => {
    // Given
    const { onClose } = renderDialog({
      step: { name: 'done', answer: { added: 1, replaced: 0, unchanged: 0 } },
    });

    const [, resultClose] = screen.getAllByRole('button', { name: 'Close' }) as [
      HTMLElement,
      HTMLElement,
    ];

    // When
    fireEvent.click(resultClose);

    // Then
    expect(screen.getByRole('status')).toHaveTextContent('Added 1, replaced 0.');
    expect(onClose).toHaveBeenCalledOnce();
  });
});
