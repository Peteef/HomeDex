import { fakeApi, status, withProviders } from '#platform/frontend/testing';
import type { FakeResponse } from '#platform/frontend/testing';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ROUTES } from '../../../../../shared/__tests__/fixtures.ts';
import { usePartnerPicker } from '../usePartnerPicker.ts';

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

const renderPicker = (putPartner: FakeResponse = { status: 204 }) => {
  const api = fakeApi({ [ROUTES.putPartner]: putPartner });
  const { result } = renderHook(usePartnerPicker, { wrapper });

  return {
    api,
    result,
  };
};

describe('usePartnerPicker', () => {
  it('should start closed', () => {
    // When
    const { result } = renderPicker();

    // Then
    expect(result.current).toMatchObject({ isOpen: false, saving: false, saveFailed: false });
  });

  it('should open and close', () => {
    // Given
    const { result } = renderPicker();

    // When
    act(() => {
      result.current.open();
    });

    const openedState = result.current.isOpen;

    act(() => {
      result.current.close();
    });

    // Then
    expect(openedState).toBe(true);
    expect(result.current.isOpen).toBe(false);
  });

  it('should save the chosen slot and close', async () => {
    // Given
    const { api, result } = renderPicker();

    act(() => {
      result.current.open();
    });

    // When
    act(() => {
      result.current.choose(4);
    });

    // Then
    await waitFor(() => {
      expect(result.current.isOpen).toBe(false);
    });

    expect(api.callsTo(ROUTES.putPartner)[0]?.body).toEqual({ slot: 4 });
  });

  it('should stay open and say the save failed when it fails', async () => {
    // Given
    const { result } = renderPicker(status(500));

    act(() => {
      result.current.open();
    });

    // When
    act(() => {
      result.current.choose(4);
    });

    // Then
    await waitFor(() => {
      expect(result.current.saveFailed).toBe(true);
    });

    expect(result.current.isOpen).toBe(true);
  });

  it('should forget a failed save when opened again', async () => {
    // Given
    const { result } = renderPicker(status(500));

    act(() => {
      result.current.open();
      result.current.choose(4);
    });

    await waitFor(() => {
      expect(result.current.saveFailed).toBe(true);
    });

    // When
    act(() => {
      result.current.close();
      result.current.open();
    });

    // Then
    await waitFor(() => {
      expect(result.current.saveFailed).toBe(false);
    });
  });
});
