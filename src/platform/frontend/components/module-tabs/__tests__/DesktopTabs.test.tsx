import { render, screen } from '@testing-library/react';
import { ChartLine, List } from 'lucide-react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { DesktopTabs } from '../DesktopTabs.tsx';
import type { ModuleTab } from '../types.ts';

const tabsWithLogCount = (count: number): ModuleTab[] => [
  { to: '/m/sample', label: 'All samples', shortLabel: 'Samples', icon: ChartLine },
  {
    to: '/m/sample/log',
    label: 'Log',
    icon: List,
    badge: { count, label: `${String(count)} new` },
  },
];

const renderAt = (path: string, logCount = 0) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <DesktopTabs label="Views" tabs={tabsWithLogCount(logCount)} />
    </MemoryRouter>,
  );

describe('DesktopTabs', () => {
  it('should name the navigation with its label', () => {
    // When
    renderAt('/m/sample');

    // Then
    expect(screen.getByRole('navigation', { name: 'Views' })).toBeInTheDocument();
  });

  it('should link each tab by its full label to its path, in order', () => {
    // When
    renderAt('/m/sample');

    // Then
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['All samples', 'Log']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/m/sample', '/m/sample/log']);
  });

  it('should mark only the tab of the current route with aria-current', () => {
    // When
    renderAt('/m/sample/log');

    // Then
    expect(screen.getByRole('link', { name: 'Log' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'All samples' })).not.toHaveAttribute('aria-current');
  });

  it('should mark only the root tab with aria-current when the root route is open', () => {
    // When
    renderAt('/m/sample');

    // Then
    expect(screen.getByRole('link', { name: 'All samples' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    expect(screen.getByRole('link', { name: 'Log' })).not.toHaveAttribute('aria-current');
  });

  it('should show the count after the label and say it to screen readers when the tab is not active', () => {
    // When
    renderAt('/m/sample', 12);

    // Then
    expect(screen.getByRole('link', { name: 'Log, 12 new' })).toHaveTextContent(/^Log12, 12 new$/);
  });

  it('should leave the badge out on the active tab', () => {
    // When
    renderAt('/m/sample/log', 12);

    // Then
    expect(screen.getByRole('link', { name: 'Log' })).toHaveTextContent(/^Log$/);
  });

  it('should be hidden at phone widths', () => {
    // When
    renderAt('/m/sample');

    // Then
    expect(screen.getByRole('navigation')).toHaveClass('hidden', 'lg:block');
  });
});
