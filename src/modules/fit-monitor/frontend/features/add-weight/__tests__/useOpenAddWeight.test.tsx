import { withProviders } from '#platform/frontend/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import { Outlet, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { useOpenAddWeight } from '../index.ts';
import type { AddWeightContext } from '../index.ts';

const Opener = () => {
  const openAddWeight = useOpenAddWeight();

  return (
    <button type="button" onClick={openAddWeight}>
      Open
    </button>
  );
};

describe('useOpenAddWeight', () => {
  it('should give the opener from the layout outlet context', () => {
    // Given
    const openAddWeight = vi.fn();
    const context: AddWeightContext = { openAddWeight };

    render(
      withProviders(
        <Routes>
          <Route element={<Outlet context={context} />}>
            <Route index element={<Opener />} />
          </Route>
        </Routes>,
      ),
    );

    // When
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));

    // Then
    expect(openAddWeight).toHaveBeenCalledOnce();
  });
});
