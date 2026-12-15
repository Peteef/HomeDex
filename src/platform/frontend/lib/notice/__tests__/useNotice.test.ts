import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useNotice } from '../useNotice.ts';

describe('useNotice', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('should hide the notice after 6 seconds', () => {
    // Given
    const { result } = renderHook(() => useNotice<string>());

    act(() => {
      result.current.show('Entry deleted.');
    });

    // When
    act(() => {
      vi.advanceTimersByTime(5_999);
    });

    // Then
    expect(result.current.notice).toBe('Entry deleted.');

    // When
    act(() => {
      vi.advanceTimersByTime(1);
    });

    // Then
    expect(result.current.notice).toBeNull();
  });

  it('should keep the notice while paused', () => {
    // Given
    const { result } = renderHook(() => useNotice<string>());

    act(() => {
      result.current.show('Entry deleted.');
      result.current.pause();
    });

    // When
    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    // Then
    expect(result.current.notice).toBe('Entry deleted.');
  });

  it('should hide the notice 6 seconds after it resumes', () => {
    // Given
    const { result } = renderHook(() => useNotice<string>());

    act(() => {
      result.current.show('Entry deleted.');
    });

    act(() => {
      vi.advanceTimersByTime(4_000);
    });

    act(() => {
      result.current.pause();
    });

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    // When
    act(() => {
      result.current.resume();
    });

    act(() => {
      vi.advanceTimersByTime(5_999);
    });

    // Then
    expect(result.current.notice).toBe('Entry deleted.');

    // When
    act(() => {
      vi.advanceTimersByTime(1);
    });

    // Then
    expect(result.current.notice).toBeNull();
  });

  it('should replace the current notice when a new one is shown', () => {
    // Given
    const { result } = renderHook(() => useNotice<string>());

    act(() => {
      result.current.show('First entry deleted.');
    });

    // When
    act(() => {
      result.current.show('Second entry deleted.');
    });

    // Then
    expect(result.current.notice).toBe('Second entry deleted.');
  });

  it('should restart the time when a notice replaces another', () => {
    // Given
    const { result } = renderHook(() => useNotice<string>());

    act(() => {
      result.current.show('First entry deleted.');
    });

    act(() => {
      vi.advanceTimersByTime(4_000);
    });

    // When
    act(() => {
      result.current.show('Second entry deleted.');
    });

    act(() => {
      vi.advanceTimersByTime(5_999);
    });

    // Then
    expect(result.current.notice).toBe('Second entry deleted.');

    // When
    act(() => {
      vi.advanceTimersByTime(1);
    });

    // Then
    expect(result.current.notice).toBeNull();
  });

  it('should start the time when a notice is shown while paused', () => {
    // Given
    const { result } = renderHook(() => useNotice<string>());

    act(() => {
      result.current.show('First entry deleted.');
    });

    act(() => {
      vi.advanceTimersByTime(4_000);
    });

    act(() => {
      result.current.pause();
    });

    // When
    act(() => {
      result.current.show('Second entry deleted.');
    });

    act(() => {
      vi.advanceTimersByTime(5_999);
    });

    // Then
    expect(result.current.notice).toBe('Second entry deleted.');

    // When
    act(() => {
      vi.advanceTimersByTime(1);
    });

    // Then
    expect(result.current.notice).toBeNull();
  });

  it('should hide the notice at once when hide is called', () => {
    // Given
    const { result } = renderHook(() => useNotice<string>());

    act(() => {
      result.current.show('Entry deleted.');
    });

    // When
    act(() => {
      result.current.hide();
    });

    // Then
    expect(result.current.notice).toBeNull();
  });
});
