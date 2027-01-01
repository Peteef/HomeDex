import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import {
  fakeApi,
  ok,
  status,
  testQueryClient,
  withProviders,
} from '../../../__tests__/helpers.tsx';
import type { ApiCall, FakeResponse } from '../../../__tests__/helpers.tsx';
import { useChoosePartner, usePartnerSlots, useYourPartner } from '../index.ts';

const useHooks = () => ({
  yourPartner: useYourPartner(),
  slots: usePartnerSlots(),
  choose: useChoosePartner(),
});

const renderHooks = async () => {
  const queryClient = testQueryClient();

  const wrapper = ({ children }: { children: ReactNode }) =>
    withProviders(children, { queryClient });

  const rendered = renderHook(useHooks, { wrapper });

  await waitFor(() => {
    expect(rendered.result.current.slots.data).toBeDefined();
    expect(rendered.result.current.yourPartner.data).toBeDefined();
  });

  return rendered;
};

type Answer = FakeResponse | (() => Promise<FakeResponse>);

const answers = (...responses: Answer[]) => {
  let index = 0;

  return (): FakeResponse | Promise<FakeResponse> => {
    const response = responses[Math.min(index, responses.length - 1)] ?? status(500);
    index += 1;
    return typeof response === 'function' ? response() : response;
  };
};

const deferred = () => {
  let resolve: (response: FakeResponse) => void = () => undefined;

  const promise = new Promise<FakeResponse>((done) => {
    resolve = done;
  });

  return {
    promise,
    resolve,
  };
};

const savedSlots = (calls: ApiCall[]) => calls.map(({ body }) => body);

describe('partner queries', () => {
  describe('useYourPartner', () => {
    it('should read your partner', async () => {
      // Given
      fakeApi({ 'GET /api/partner': ok({ slot: 2 }), 'GET /api/partners': ok({ slots: [2] }) });

      // When
      const { result } = await renderHooks();

      // Then
      expect(result.current.yourPartner.data).toBe(2);
    });
  });

  describe('usePartnerSlots', () => {
    it('should read the slots that have art', async () => {
      // Given
      fakeApi({
        'GET /api/partner': ok({ slot: null }),
        'GET /api/partners': ok({ slots: [1, 5] }),
      });

      // When
      const { result } = await renderHooks();

      // Then
      expect(result.current.slots.data).toEqual([1, 5]);
    });
  });

  describe('useChoosePartner', () => {
    it('should end the save only after your partner was read again', async () => {
      // Given
      const refetch = deferred();

      const api = fakeApi({
        'GET /api/partner': answers(ok({ slot: null }), () => refetch.promise),
        'GET /api/partners': ok({ slots: [1, 5] }),
        'PUT /api/partner': status(204),
      });

      const { result } = await renderHooks();

      // When
      act(() => {
        result.current.choose.mutate(5);
      });

      // Then
      await waitFor(() => {
        expect(api.callsTo('GET /api/partner')).toHaveLength(2);
      });

      expect(result.current.choose.isPending).toBe(true);
      refetch.resolve(ok({ slot: 5 }));

      await waitFor(() => {
        expect(result.current.choose.isSuccess).toBe(true);
      });

      expect(savedSlots(api.callsTo('PUT /api/partner'))).toEqual([{ slot: 5 }]);
      expect(result.current.yourPartner.data).toBe(5);
    });

    it('should show the saved partner when the refetch fails', async () => {
      // Given
      fakeApi({
        'GET /api/partner': answers(ok({ slot: null }), status(500)),
        'GET /api/partners': ok({ slots: [1, 5] }),
        'PUT /api/partner': status(204),
      });

      const { result } = await renderHooks();

      // When
      await act(() => result.current.choose.mutateAsync(5));

      // Then
      await waitFor(() => {
        expect(result.current.yourPartner.isError).toBe(true);
      });

      expect(result.current.yourPartner.data).toBe(5);
    });

    it('should report a failed save', async () => {
      // Given
      fakeApi({
        'GET /api/partner': ok({ slot: null }),
        'GET /api/partners': ok({ slots: [1, 5] }),
        'PUT /api/partner': status(500),
      });

      const { result } = await renderHooks();

      // When
      await act(async () => {
        await result.current.choose.mutateAsync(5).catch(() => undefined);
      });

      // Then
      await waitFor(() => {
        expect(result.current.choose.isError).toBe(true);
      });

      expect(result.current.yourPartner.data).toBeNull();
    });

    it('should refresh the slots when the chosen art went away', async () => {
      // Given
      fakeApi({
        'GET /api/partner': ok({ slot: null }),
        'GET /api/partners': answers(ok({ slots: [1, 5] }), ok({ slots: [1] })),
        'PUT /api/partner': status(400),
      });

      const { result } = await renderHooks();

      // When
      await act(async () => {
        await result.current.choose.mutateAsync(5).catch(() => undefined);
      });

      // Then
      await waitFor(() => {
        expect(result.current.slots.data).toEqual([1]);
      });
    });

    it('should keep the slots when the save failed for another reason', async () => {
      // Given
      const api = fakeApi({
        'GET /api/partner': ok({ slot: null }),
        'GET /api/partners': ok({ slots: [1, 5] }),
        'PUT /api/partner': status(500),
      });

      const { result } = await renderHooks();

      // When
      await act(async () => {
        await result.current.choose.mutateAsync(5).catch(() => undefined);
      });

      // Then
      expect(api.callsTo('GET /api/partners')).toHaveLength(1);
    });
  });
});
