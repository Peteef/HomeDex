import { fakeApi, withProviders } from '#platform/frontend/testing';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import FitMonitor from '../index.tsx';

// fakeApi({}) has no routes, so every data call of the pages answers 404; these tests check only
// the tabs and the headings.
const openAt = (path: string) => {
  fakeApi({});

  return render(
    withProviders(
      <Routes>
        <Route path="/m/fit-monitor/*" element={<FitMonitor />} />
      </Routes>,
      { path },
    ),
  ).container;
};

const viewHeading = () => screen.getByRole('heading', { level: 2 }).textContent;

// Both tab forms are in the document; CSS shows one of them.
const tabLinks = (name: string) => screen.getAllByRole('link', { name });

describe('fit monitor module page', () => {
  it('should open the Chart tab first', () => {
    // When
    openAt('/m/fit-monitor');

    // Then
    expect(screen.getByRole('heading', { level: 1, name: 'Fit Monitor' })).toBeInTheDocument();
    expect(viewHeading()).toBe('Chart');

    tabLinks('Chart').forEach((link) => {
      expect(link).toHaveAttribute('aria-current', 'page');
    });
  });

  it('should open Entries when its tab is chosen', () => {
    // Given
    const container = openAt('/m/fit-monitor');

    // When
    // The phone tab bar is portaled to document.body, so within(container) finds only the desktop
    // tabs.
    fireEvent.click(within(container).getByRole('link', { name: 'Entries' }));

    // Then
    expect(viewHeading()).toBe('Entries');

    tabLinks('Entries').forEach((link) => {
      expect(link).toHaveAttribute('aria-current', 'page');
    });
  });

  it('should open Entries at its path', () => {
    // When
    openAt('/m/fit-monitor/entries');

    // Then
    expect(viewHeading()).toBe('Entries');
  });

  it('should go to the Chart tab when the path is unknown', () => {
    // When
    openAt('/m/fit-monitor/unknown');

    // Then
    expect(viewHeading()).toBe('Chart');

    tabLinks('Chart').forEach((link) => {
      expect(link).toHaveAttribute('aria-current', 'page');
    });
  });
});
