import { fakeApi, ok, status, withProviders } from '#platform/frontend/testing';
import type { FakeResponse } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { PlantSummary } from '../../plants/index.ts';
import { useWateringWithUndo } from '../index.ts';

const PLANTS = 'GET /api/m/plant-assistant/plants';
const WATER_FERN = 'POST /api/m/plant-assistant/plants/1/waterings';
const UNDO_FERN = 'POST /api/m/plant-assistant/plants/1/waterings/7/undo';
const PREVIOUS = { lastWateredOn: '2026-11-10', nextWateringOn: '2026-11-17' };
const WATERED = { status: 201, body: { wateringId: 7, previous: PREVIOUS } };

const FERN: PlantSummary = {
  id: 1,
  name: "Bulbasaur's fern",
  description: null,
  tags: [],
  photoId: null,
  lastWateredOn: '2026-11-10',
  nextWateringOn: '2026-11-17',
  daysUntil: -3,
  urgency: 'overdue',
};

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

const renderWatering = (routes: Parameters<typeof fakeApi>[0]) => {
  const api = fakeApi({ [PLANTS]: ok({ today: '2026-11-20', plants: [] }), ...routes });
  const { result } = renderHook(useWateringWithUndo, { wrapper });

  return {
    api,
    result,
  };
};

describe('useWateringWithUndo', () => {
  it('should show no notice before a watering', () => {
    // When
    const { result } = renderWatering({});

    // Then
    expect(result.current.message).toBeNull();
    expect(result.current.canUndo).toBe(false);
  });

  it('should water the plant and offer to undo it', async () => {
    // Given
    const { api, result } = renderWatering({ [WATER_FERN]: WATERED });

    // When
    await act(() => result.current.water(FERN));

    // Then
    expect(api.callsTo(WATER_FERN)).toHaveLength(1);
    expect(result.current.message).toBe("Bulbasaur's fern watered.");
    expect(result.current.canUndo).toBe(true);
  });

  it('should undo the watering with the dates before it and hide the notice', async () => {
    // Given
    const { api, result } = renderWatering({
      [WATER_FERN]: WATERED,
      [UNDO_FERN]: { status: 204 },
    });

    await act(() => result.current.water(FERN));

    // When
    act(() => {
      result.current.undo();
    });

    // Then
    await waitFor(() => {
      expect(result.current.message).toBeNull();
    });

    expect(api.callsTo(UNDO_FERN)[0]?.body).toEqual({ previous: PREVIOUS });
  });

  it('should be undoing when the undo has no answer yet', async () => {
    // Given
    const { result } = renderWatering({
      [WATER_FERN]: WATERED,
      [UNDO_FERN]: () => new Promise<FakeResponse>(() => undefined),
    });

    await act(() => result.current.water(FERN));
    expect(result.current.undoing).toBe(false);

    // When
    act(() => {
      result.current.undo();
    });

    // Then
    await waitFor(() => {
      expect(result.current.undoing).toBe(true);
    });
  });

  it('should keep the notice when it is paused and hide it 6 seconds after it resumes', () => {
    // Given
    vi.useFakeTimers();
    const { result } = renderWatering({});

    act(() => {
      result.current.showAlreadyDone(FERN);
    });

    // When
    act(() => {
      result.current.pause();
    });

    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    // Then
    expect(result.current.message).toBe("Someone already took care of Bulbasaur's fern.");

    // When
    act(() => {
      result.current.resume();
    });

    act(() => {
      vi.advanceTimersByTime(5_999);
    });

    // Then
    expect(result.current.message).toBe("Someone already took care of Bulbasaur's fern.");

    // When
    act(() => {
      vi.advanceTimersByTime(1);
    });

    // Then
    expect(result.current.message).toBeNull();
  });

  it('should say so when someone else watered the plant first', async () => {
    // Given
    const { result } = renderWatering({ [WATER_FERN]: status(409) });

    // When
    await act(() => result.current.water(FERN));

    // Then
    expect(result.current.message).toBe("Someone already took care of Bulbasaur's fern.");
    expect(result.current.canUndo).toBe(false);
  });

  it('should say so when the watering cannot be saved', async () => {
    // Given
    const { result } = renderWatering({ [WATER_FERN]: status(500) });

    // When
    await act(() => result.current.water(FERN));

    // Then
    expect(result.current.message).toBe("Can't save that Bulbasaur's fern was watered. Try again.");
  });

  it('should say so when the watering can no longer be undone', async () => {
    // Given
    const { result } = renderWatering({ [WATER_FERN]: WATERED, [UNDO_FERN]: status(409) });
    await act(() => result.current.water(FERN));

    // When
    act(() => {
      result.current.undo();
    });

    // Then
    await waitFor(() => {
      expect(result.current.message).toBe("Can't undo any more: the plant changed meanwhile.");
    });

    expect(result.current.canUndo).toBe(false);
  });

  it('should say so when the undo fails', async () => {
    // Given
    const { result } = renderWatering({ [WATER_FERN]: WATERED, [UNDO_FERN]: status(500) });
    await act(() => result.current.water(FERN));

    // When
    act(() => {
      result.current.undo();
    });

    // Then
    await waitFor(() => {
      expect(result.current.message).toBe("Can't undo. Try again.");
    });
  });

  it('should send no undo when there is no watering to undo', () => {
    // Given
    const { api, result } = renderWatering({ [UNDO_FERN]: { status: 204 } });

    // When
    act(() => {
      result.current.undo();
    });

    // Then
    expect(api.callsTo(UNDO_FERN)).toHaveLength(0);
  });

  it('should say someone else took care of a plant when asked', () => {
    // Given
    const { result } = renderWatering({});

    // When
    act(() => {
      result.current.showAlreadyDone(FERN);
    });

    // Then
    expect(result.current.message).toBe("Someone already took care of Bulbasaur's fern.");
  });
});
