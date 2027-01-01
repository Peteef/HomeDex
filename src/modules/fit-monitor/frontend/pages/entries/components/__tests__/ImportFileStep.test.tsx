import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ImportFileStep } from '../ImportFileStep.tsx';
import type { FileRefusal } from '../ImportFileStep.tsx';

const fileField = () => screen.getByLabelText('Choose a CSV file');

describe('ImportFileStep', () => {
  it('should say which columns it reads and take CSV files', () => {
    // When
    render(<ImportFileStep refusal={null} onChoose={vi.fn()} />);

    // Then
    expect(
      screen.getByText(
        'The file needs a date and a weight column, and may have a note column. Other columns are ignored. A row on a date you already have replaces that entry.',
      ),
    ).toBeInTheDocument();

    expect(fileField()).toHaveAttribute('type', 'file');
    expect(fileField()).toHaveAttribute('accept', '.csv,text/csv');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('should report the chosen file', () => {
    // Given
    const onChoose = vi.fn();
    render(<ImportFileStep refusal={null} onChoose={onChoose} />);
    const file = new File(['date,weight'], 'weights.csv', { type: 'text/csv' });

    // When
    fireEvent.change(fileField(), { target: { files: [file] } });

    // Then
    expect(onChoose).toHaveBeenCalledWith(file);
  });

  it('should report nothing when no file is chosen', () => {
    // Given
    const onChoose = vi.fn();
    render(<ImportFileStep refusal={null} onChoose={onChoose} />);

    // When
    fireEvent.change(fileField(), { target: { files: [] } });

    // Then
    expect(onChoose).not.toHaveBeenCalled();
  });

  it.each<[FileRefusal, string]>([
    ['tooLarge', 'The file is larger than 1 MB.'],
    ['tooManyRows', 'The file has more than 5000 rows.'],
    ['unreadable', "Couldn't read the file."],
  ])('should say why the file was refused when it is %s', (refusal, message) => {
    // When
    render(<ImportFileStep refusal={refusal} onChoose={vi.fn()} />);

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(fileField()).toHaveAccessibleDescription(message);
  });
});
