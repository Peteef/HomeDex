import { withProviders } from '#platform/frontend/testing';
import { render, screen, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ModuleLayout } from '../ModuleLayout.tsx';

const openLayout = () =>
  render(
    withProviders(
      <Routes>
        <Route path="/m/fit-monitor" element={<ModuleLayout />}>
          <Route index element={<p>Page content</p>} />
        </Route>
      </Routes>,
      { path: '/m/fit-monitor' },
    ),
  ).container;

const linkTargets = (navigation: HTMLElement) =>
  within(navigation)
    .getAllByRole('link')
    .map((link) => [link.textContent, link.getAttribute('href')]);

describe('ModuleLayout', () => {
  it('should show the title and both tabs', () => {
    // When
    openLayout();

    // Then
    expect(screen.getByRole('heading', { level: 1, name: 'Fit Monitor' })).toBeInTheDocument();

    const tabTargets = [
      ['Chart', '/m/fit-monitor'],
      ['Entries', '/m/fit-monitor/entries'],
    ];

    // Both tab forms are in the document; CSS shows one of them.
    expect(screen.getAllByRole('navigation', { name: 'Views' }).map(linkTargets)).toEqual([
      tabTargets,
      tabTargets,
    ]);
  });

  it('should show the tab icons in the phone tab bar', () => {
    // When
    const container = openLayout();

    // Then
    // The phone tab bar is portaled to document.body, outside the container.
    const [chart, entries] = screen
      .getAllByRole('link')
      .filter((link) => !container.contains(link));

    expect(chart).toHaveTextContent('Chart');
    expect(chart?.querySelector('svg.lucide-chart-line')).toBeInTheDocument();
    expect(entries).toHaveTextContent('Entries');
    expect(entries?.querySelector('svg.lucide-list')).toBeInTheDocument();
  });

  it('should show the page under the tabs', () => {
    // When
    const container = openLayout();

    // Then
    // The phone tab bar is portaled to document.body, so within(container) finds only the desktop
    // tabs.
    const tabList = within(container).getByRole('navigation', { name: 'Views' });
    const page = screen.getByText('Page content');
    expect(tabList.compareDocumentPosition(page)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
