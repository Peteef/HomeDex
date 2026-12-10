import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { readWeight } from '../../../../features/entries/index.ts';
import { useCellEditor } from '../useCellEditor.ts';

const renderEditor = (save: (weightKg: number) => Promise<void>) =>
  renderHook(() => useCellEditor({ read: readWeight, save })).result;

const editWeight = (save: (weightKg: number) => Promise<void>, text: string) => {
  const result = renderEditor(save);

  act(() => {
    result.current.start('72.5');
  });

  act(() => {
    result.current.change(text);
  });

  return result;
};

describe('useCellEditor', () => {
  it('should not edit at first', () => {
    // When
    const result = renderEditor(vi.fn());

    // Then
    expect(result.current.edit).toBeNull();
  });

  it('should start with the given text', () => {
    // Given
    const result = renderEditor(vi.fn());

    // When
    act(() => {
      result.current.start('72.5');
    });

    // Then
    expect(result.current.edit).toEqual({ initial: '72.5', text: '72.5', saving: false });
  });

  it('should save the read value and end when it is saved', async () => {
    // Given
    const save = vi.fn(() => Promise.resolve());
    const result = editWeight(save, '73,1');

    // When
    act(() => {
      result.current.commit();
    });

    // Then
    expect(save).toHaveBeenCalledWith(73.1);

    await waitFor(() => {
      expect(result.current.edit).toBeNull();
    });
  });

  it('should show that it saves until the save ends', () => {
    // Given
    const result = editWeight(() => new Promise<void>(vi.fn()), '73');

    // When
    act(() => {
      result.current.commit();
    });

    // Then
    expect(result.current.edit).toEqual({ initial: '72.5', text: '73', saving: true });
  });

  it('should keep the text with its error when the value is invalid', () => {
    // Given
    const save = vi.fn(() => Promise.resolve());
    const result = editWeight(save, '500');

    // When
    act(() => {
      result.current.commit();
    });

    // Then
    expect(save).not.toHaveBeenCalled();

    expect(result.current.edit).toEqual({
      initial: '72.5',
      text: '500',
      saving: false,
      error: 'weightOutOfRange',
    });
  });

  it('should clear the error when the text changes', () => {
    // Given
    const result = editWeight(vi.fn(), '500');

    act(() => {
      result.current.commit();
    });

    // When
    act(() => {
      result.current.change('50');
    });

    // Then
    expect(result.current.edit).toEqual({ initial: '72.5', text: '50', saving: false });
  });

  it('should keep the text with saveFailed when the save fails', async () => {
    // Given
    const result = editWeight(() => Promise.reject(new Error('fake')), '73');

    // When
    act(() => {
      result.current.commit();
    });

    // Then
    await waitFor(() => {
      expect(result.current.edit).toEqual({
        initial: '72.5',
        text: '73',
        saving: false,
        error: 'saveFailed',
      });
    });
  });

  it('should save again after a failed save', async () => {
    // Given
    const save = vi.fn().mockRejectedValueOnce(new Error('fake')).mockResolvedValueOnce(undefined);
    const result = editWeight(save, '73');

    act(() => {
      result.current.commit();
    });

    await waitFor(() => {
      expect(result.current.edit?.error).toBe('saveFailed');
    });

    // When
    act(() => {
      result.current.commit();
    });

    // Then
    await waitFor(() => {
      expect(result.current.edit).toBeNull();
    });

    expect(save).toHaveBeenCalledTimes(2);
  });

  it('should end without saving when the text did not change', () => {
    // Given
    const save = vi.fn(() => Promise.resolve());
    const result = editWeight(save, '72.5');

    // When
    act(() => {
      result.current.commit();
    });

    // Then
    expect(save).not.toHaveBeenCalled();
    expect(result.current.edit).toBeNull();
  });

  it('should save once when committed again while saving', () => {
    // Given
    const save = vi.fn(() => new Promise<void>(vi.fn()));
    const result = editWeight(save, '73');

    // When
    act(() => {
      result.current.commit();
    });

    act(() => {
      result.current.commit();
    });

    // Then
    expect(save).toHaveBeenCalledOnce();
  });

  it('should end without saving when cancelled', () => {
    // Given
    const save = vi.fn(() => Promise.resolve());
    const result = editWeight(save, '73');

    // When
    act(() => {
      result.current.cancel();
    });

    // Then
    expect(result.current.edit).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });

  it('should not save when committed after a cancel', () => {
    // Given
    const save = vi.fn(() => Promise.resolve());
    const result = editWeight(save, '73');
    const { commit } = result.current;

    // When
    act(() => {
      result.current.cancel();
    });

    act(() => {
      commit();
    });

    // Then
    expect(save).not.toHaveBeenCalled();
  });
});
