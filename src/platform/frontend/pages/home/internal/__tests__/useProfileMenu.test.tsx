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
    // Given
    withPartnerApi(status(204));

    // When
    const menu = renderMenu();

    // Then
    expect(menu.current.menuOpen).toBe(false);
    expect(menu.current.pickerOpen).toBe(false);
  });

  it('should follow the popup as it opens and closes', () => {
    // Given
    withPartnerApi(status(204));
    const menu = renderMenu();

    act(() => {
      menu.current.followMenu(true);
    });

    const openedState = menu.current.menuOpen;

    // When
    act(() => {
      menu.current.followMenu(false);
    });

    // Then
    expect(openedState).toBe(true);
    expect(menu.current.menuOpen).toBe(false);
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

  it('should read your partner and the partners', async () => {
    // Given
    fakeApi({
      'GET /api/partner': ok({ slot: 2 }),
      'GET /api/partners': ok({ slots: [1, 2] }),
    });

    // When
    const menu = renderMenu();

    // Then
    await waitFor(() => {
      expect(menu.current.yourSlot).toBe(2);
    });

    expect(menu.current.slots).toEqual([1, 2]);
    expect(menu.current.loadFailed).toBe(false);
  });

  it('should read the partners again when the picker opens', async () => {
    // Given
    const api = withPartnerApi(status(204));
    const menu = renderMenu();

    await waitFor(() => {
      expect(menu.current.slots).toEqual([1, 2]);
    });

    // When
    openPicker(menu);

    // Then
    await waitFor(() => {
      expect(api.callsTo('GET /api/partners')).toHaveLength(2);
    });
  });

  it.each([
    ['your partner', { 'GET /api/partner': status(500), 'GET /api/partners': ok({ slots: [1] }) }],
    ['the partners', { 'GET /api/partner': ok({ slot: null }), 'GET /api/partners': status(500) }],
  ])('should say the load failed when %s failed to load', async (_, routes) => {
    // Given
    fakeApi(routes);

    // When
    const menu = renderMenu();

    // Then
    await waitFor(() => {
      expect(menu.current.loadFailed).toBe(true);
    });
  });

  it('should read both again on retry', async () => {
    // Given
    let reachable = false;

    fakeApi({
      'GET /api/partner': () => (reachable ? ok({ slot: 1 }) : status(500)),
      'GET /api/partners': ok({ slots: [1] }),
    });

    const menu = renderMenu();

    await waitFor(() => {
      expect(menu.current.loadFailed).toBe(true);
    });

    reachable = true;

    // When
    act(() => {
      menu.current.retryLoad();
    });

    // Then
    await waitFor(() => {
      expect(menu.current.yourSlot).toBe(1);
    });

    expect(menu.current.loadFailed).toBe(false);
  });

  it('should sign out', async () => {
    // Given
    const api = fakeApi({
      'GET /api/partner': ok({ slot: null }),
      'GET /api/partners': ok({ slots: [] }),
      'POST /api/auth/logout': status(204),
    });

    const menu = renderMenu();

    // When
    act(() => {
      menu.current.signOut();
    });

    // Then
    await waitFor(() => {
      expect(api.callsTo('POST /api/auth/logout')).toHaveLength(1);
    });
  });

  it('should forget a failed sign-out when the popup opens again', async () => {
    // Given
    fakeApi({
      'GET /api/partner': ok({ slot: null }),
      'GET /api/partners': ok({ slots: [] }),
      'POST /api/auth/logout': status(500),
    });

    const menu = renderMenu();

    act(() => {
      menu.current.followMenu(true);
      menu.current.signOut();
    });

    await waitFor(() => {
      expect(menu.current.signOutFailed).toBe(true);
    });

    act(() => {
      menu.current.followMenu(false);
    });

    // When
    act(() => {
      menu.current.followMenu(true);
    });

    // Then
    expect(menu.current.signOutFailed).toBe(false);
  });
});
