import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import {
  fakeApi,
  ok,
  status,
  testQueryClient,
  withProviders,
} from '../../../../__tests__/helpers.tsx';
import type { FakeResponse } from '../../../../__tests__/helpers.tsx';
import { useProfileMenu } from '../useProfileMenu.ts';

const renderMenu = () => {
  const queryClient = testQueryClient();

  const wrapper = ({ children }: { children: ReactNode }) =>
    withProviders(children, { queryClient });

  return renderHook(useProfileMenu, { wrapper }).result;
};

const withPartnerApi = (save: FakeResponse | (() => Promise<FakeResponse>)) =>
  fakeApi({
    'GET /api/partner': ok({ slot: null }),
    'GET /api/partners': ok({ slots: [1, 2] }),
    'PUT /api/partner': save,
  });

const openPicker = (menu: ReturnType<typeof renderMenu>) => {
  act(() => {
    menu.current.openPicker();
  });
};

describe('useProfileMenu', () => {
  it('should start with the popup and the picker closed', () => {
    // When
    const menu = renderMenu();

    // Then
    expect(menu.current.menuOpen).toBe(false);
    expect(menu.current.pickerOpen).toBe(false);
  });

  it('should follow the popup as it opens and closes', () => {
    // Given
    const menu = renderMenu();

    // When
    act(() => {
      menu.current.setMenuOpen(true);
    });

    // Then
    expect(menu.current.menuOpen).toBe(true);
  });

  it('should save the chosen slot and close', async () => {
    // Given
    const api = withPartnerApi(status(204));
    const menu = renderMenu();
    openPicker(menu);

    // When
    act(() => {
      menu.current.choose(2);
    });

    // Then
    await waitFor(() => {
      expect(menu.current.pickerOpen).toBe(false);
    });

    expect(api.callsTo('PUT /api/partner').map(({ body }) => body)).toEqual([{ slot: 2 }]);
  });

  it('should stay open and say the save failed when it fails', async () => {
    // Given
    withPartnerApi(status(500));
    const menu = renderMenu();
    openPicker(menu);

    // When
    act(() => {
      menu.current.choose(2);
    });

    // Then
    await waitFor(() => {
      expect(menu.current.saveFailed).toBe(true);
    });

    expect(menu.current.pickerOpen).toBe(true);
  });

  it('should forget a failed save when opened again', async () => {
    // Given
    withPartnerApi(status(500));
    const menu = renderMenu();
    openPicker(menu);

    act(() => {
      menu.current.choose(2);
    });

    await waitFor(() => {
      expect(menu.current.saveFailed).toBe(true);
    });

    act(() => {
      menu.current.closePicker();
    });

    // When
    openPicker(menu);

    // Then
    expect(menu.current.saveFailed).toBe(false);
    expect(menu.current.pickerOpen).toBe(true);
  });

  it('should stay open while the save is pending', async () => {
    // Given
    withPartnerApi(() => new Promise<FakeResponse>(() => undefined));
    const menu = renderMenu();
    openPicker(menu);

    act(() => {
      menu.current.choose(2);
    });

    await waitFor(() => {
      expect(menu.current.saving).toBe(true);
    });

    // When
    act(() => {
      menu.current.closePicker();
    });

    // Then
    expect(menu.current.pickerOpen).toBe(true);
  });

  it('should close the picker when no save is pending', () => {
    // Given
    const menu = renderMenu();
    openPicker(menu);

    // When
    act(() => {
      menu.current.closePicker();
    });

    // Then
    expect(menu.current.pickerOpen).toBe(false);
  });
});
