import { fakeApi, ok, withProviders } from '#platform/frontend/testing';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ROUTES, STATUS } from '../../../../shared/__tests__/fixtures.ts';
import { useStatus } from '../index.ts';

const wrapper = ({ children }: { children: ReactNode }) => withProviders(children);

describe('useStatus', () => {
  it('should load your status', async () => {
    // Given
    fakeApi({ [ROUTES.status]: ok(STATUS) });

    // When
    const { result } = renderHook(() => useStatus(), { wrapper });

    // Then
    await waitFor(() => {
      expect(result.current.data).toEqual(STATUS);
    });
  });
});
