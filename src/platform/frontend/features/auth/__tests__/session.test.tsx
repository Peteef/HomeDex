import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  fakeApi,
  signedIn,
  status,
  TEST_USER,
  testQueryClient,
  withProviders,
} from '../../../__tests__/helpers.tsx';
import { LANGUAGE_STORAGE_KEY } from '../../../lib/i18n/index.ts';
import { rememberAccount, rememberedAccount } from '../rememberedAccount.ts';
import { useLogin, useLogout } from '../session.ts';

const SESSION_KEY = ['session'];
const TAB_DATA_KEY = 'homedex.fake.draft';
const OTHER_USER = { id: 2, username: 'Brock' };

const renderWith = <T,>(hook: () => T, queryClient = testQueryClient()) => {
  const { result } = renderHook(hook, {
    wrapper: ({ children }) => withProviders(children, { queryClient }),
  });

  return {
    result,
    queryClient,
  };
};

describe('session', () => {
  describe('useLogin', () => {
    it('should store the new user and drop data cached for the previous one', async () => {
      // Given
      fakeApi({ 'POST /api/auth/login': signedIn(OTHER_USER) });
      const queryClient = testQueryClient();
      queryClient.setQueryData(['tiles'], ['private tile']);
      const { result } = renderWith(useLogin, queryClient);

      // When
      result.current.mutate({ username: 'Brock', password: 'fake-password' });

      // Then
      await waitFor(() => {
        expect(queryClient.getQueryData(SESSION_KEY)).toEqual(OTHER_USER);
      });

      expect(queryClient.getQueryData(['tiles'])).toBeUndefined();
    });

    it('should remember who signed in, as the server spells the name', async () => {
      // Given
      fakeApi({ 'POST /api/auth/login': signedIn(OTHER_USER) });
      const { result } = renderWith(useLogin);

      // When
      result.current.mutate({ username: 'brock', password: 'fake-password' });

      // Then
      await waitFor(() => {
        expect(rememberedAccount()).toBe('Brock');
      });
    });

    it('should clear the tab storage when a user signs in', async () => {
      // Given
      fakeApi({ 'POST /api/auth/login': signedIn(OTHER_USER) });
      sessionStorage.setItem(TAB_DATA_KEY, 'unsaved form');
      const { result, queryClient } = renderWith(useLogin);

      // When
      result.current.mutate({ username: 'Brock', password: 'fake-password' });

      // Then
      await waitFor(() => {
        expect(queryClient.getQueryData(SESSION_KEY)).toEqual(OTHER_USER);
      });

      expect(sessionStorage.length).toBe(0);
    });
  });

  describe('useLogout', () => {
    it('should keep the remembered username and language when the user signs out', async () => {
      // Given
      fakeApi({ 'POST /api/auth/logout': { status: 204 } });
      rememberAccount('Misty');
      localStorage.setItem(LANGUAGE_STORAGE_KEY, 'pl');
      const { result } = renderWith(useLogout);

      // When
      result.current.mutate();

      // Then
      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(rememberedAccount()).toBe('Misty');
      expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('pl');
    });

    it('should clear the tab storage when the user signs out', async () => {
      // Given
      fakeApi({ 'POST /api/auth/logout': { status: 204 } });
      sessionStorage.setItem(TAB_DATA_KEY, 'unsaved form');
      const { result } = renderWith(useLogout);

      // When
      result.current.mutate();

      // Then
      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true);
      });

      expect(sessionStorage.length).toBe(0);
    });

    it('should keep the tab storage when the sign-out fails', async () => {
      // Given
      fakeApi({ 'POST /api/auth/logout': status(500) });
      sessionStorage.setItem(TAB_DATA_KEY, 'unsaved form');
      const { result } = renderWith(useLogout);

      // When
      result.current.mutate();

      // Then
      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(sessionStorage.getItem(TAB_DATA_KEY)).toBe('unsaved form');
    });

    it('should clear the session and every cached query', async () => {
      // Given
      fakeApi({ 'POST /api/auth/logout': { status: 204 } });
      const queryClient = testQueryClient();
      queryClient.setQueryData(SESSION_KEY, TEST_USER);
      queryClient.setQueryData(['tiles'], ['private tile']);
      const { result } = renderWith(useLogout, queryClient);

      // When
      result.current.mutate();

      // Then
      await waitFor(() => {
        expect(queryClient.getQueryData(SESSION_KEY)).toBeNull();
      });

      expect(queryClient.getQueryData(['tiles'])).toBeUndefined();
    });
  });
});
