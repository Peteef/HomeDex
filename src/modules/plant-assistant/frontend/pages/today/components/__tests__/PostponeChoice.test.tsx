import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PostponeChoice } from '../PostponeChoice.tsx';

const renderChoice = (props: { postponing?: boolean; failed?: boolean } = {}) => {
  const onPostpone = vi.fn();
  render(<PostponeChoice postponing={false} failed={false} onPostpone={onPostpone} {...props} />);
  return onPostpone;
};

const otherDays = () => screen.getByLabelText('Other number of days');

const typeDays = (days: string) => {
  fireEvent.change(otherDays(), { target: { value: days } });
};

const pressPostpone = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Postpone' }));
};

describe('PostponeChoice', () => {
  it('should choose nothing when it opens', () => {
    // When
    renderChoice();

    // Then
    expect(screen.getByRole('group', { name: 'Postpone by' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio').filter((radio) => radio.matches(':checked'))).toEqual([]);
    expect(otherDays()).toHaveValue(null);
  });

  it('should postpone only after Postpone is pressed', () => {
    // Given
    const onPostpone = renderChoice();

    // When
    fireEvent.click(screen.getByRole('radio', { name: '2 days' }));

    // Then
    expect(screen.getByRole('radio', { name: '2 days' })).toBeChecked();
    expect(onPostpone).not.toHaveBeenCalled();
  });

  it.each([
    ['1 day', 1],
    ['2 days', 2],
    ['3 days', 3],
  ])('should postpone by the quick option chosen, %s', (option, days) => {
    // Given
    const onPostpone = renderChoice();
    fireEvent.click(screen.getByRole('radio', { name: option }));

    // When
    pressPostpone();

    // Then
    expect(onPostpone).toHaveBeenCalledExactlyOnceWith(days);
  });

  it.each([
    ['1', 1],
    ['30', 30],
  ])('should postpone by the days typed, %s', (typed, days) => {
    // Given
    const onPostpone = renderChoice();
    typeDays(typed);

    // When
    pressPostpone();

    // Then
    expect(onPostpone).toHaveBeenCalledExactlyOnceWith(days);
  });

  it('should clear the quick option when days are typed', () => {
    // Given
    const onPostpone = renderChoice();
    fireEvent.click(screen.getByRole('radio', { name: '3 days' }));

    // When
    typeDays('12');
    pressPostpone();

    // Then
    expect(screen.getByRole('radio', { name: '3 days' })).not.toBeChecked();
    expect(onPostpone).toHaveBeenCalledExactlyOnceWith(12);
  });

  it('should clear the typed days when a quick option is chosen', () => {
    // Given
    const onPostpone = renderChoice();
    typeDays('12');

    // When
    fireEvent.click(screen.getByRole('radio', { name: '1 day' }));
    pressPostpone();

    // Then
    expect(otherDays()).toHaveValue(null);
    expect(onPostpone).toHaveBeenCalledExactlyOnceWith(1);
  });

  it.each([
    ['nothing', ''],
    ['0', '0'],
    ['31', '31'],
  ])('should show the error when nothing valid is chosen, %s', (_case, typed) => {
    // Given
    const onPostpone = renderChoice();
    typeDays(typed);

    // When
    pressPostpone();

    // Then
    expect(onPostpone).not.toHaveBeenCalled();
    expect(otherDays()).toHaveAccessibleDescription('Enter whole days from 1 to 30.');
  });

  it('should clear the error when a quick option is chosen', () => {
    // Given
    renderChoice();
    pressPostpone();

    // When
    fireEvent.click(screen.getByRole('radio', { name: '2 days' }));

    // Then
    expect(otherDays()).not.toHaveAccessibleDescription();
  });

  it('should disable the choices while postponing', () => {
    // When
    renderChoice({ postponing: true });

    // Then
    expect(screen.getByRole('radio', { name: '1 day' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Postpone' })).toBeDisabled();
  });

  it('should say so when postponing failed', () => {
    // When
    renderChoice({ failed: true });

    // Then
    expect(screen.getByRole('alert')).toHaveTextContent("Can't postpone. Try again.");
  });
});
