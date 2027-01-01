import { render, screen } from '@testing-library/react';
import { ChartLine, List } from 'lucide-react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { MobileTabBar } from '../MobileTabBar.tsx';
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
      <MobileTabBar label="Views" tabs={tabsWithLogCount(logCount)} />
    </MemoryRouter>,
  );

describe('MobileTabBar', () => {
  it('should name the navigation with its label', () => {
    // When
    renderAt('/m/sample');

    // Then
    expect(screen.getByRole('navigation', { name: 'Views' })).toBeInTheDocument();
  });

  it('should link each tab by its short label, or its label without one, to its path, in order', () => {
    // When
    renderAt('/m/sample');

    // Then
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Samples', 'Log']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/m/sample', '/m/sample/log']);
  });

  it('should show each tab icon above its label, hidden from screen readers', () => {
    // When
    renderAt('/m/sample');

    // Then
    screen.getAllByRole('link').forEach((link) => {
      expect(link.firstElementChild?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });
  });

  it('should mark only the tab of the current route with aria-current', () => {
    // When
    renderAt('/m/sample/log');

    // Then
    expect(screen.getByRole('link', { name: 'Log' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Samples' })).not.toHaveAttribute('aria-current');
  });

  it('should mark only the root tab with aria-current when the root route is open', () => {
    // When
    renderAt('/m/sample');

    // Then
    expect(screen.getByRole('link', { name: 'Samples' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Log' })).not.toHaveAttribute('aria-current');
  });

  it('should show the count on the icon and say it to screen readers when the tab is not active', () => {
    // When
    renderAt('/m/sample', 4);

    // Then
    const link = screen.getByRole('link', { name: 'Log, 4 new' });
    expect(link.firstElementChild).toHaveTextContent(/^4$/);
  });

  it('should leave the badge out on the active tab', () => {
    // When
    renderAt('/m/sample/log', 4);

    // Then
    expect(screen.getByRole('link', { name: 'Log' })).toHaveTextContent(/^Log$/);
  });

  it('should render into the document body', () => {
    // When
    const { container } = renderAt('/m/sample');

    // Then
    expect(container).toBeEmptyDOMElement();
    expect(screen.getByRole('navigation').parentElement).toBe(document.body);
  });

  it('should take its border, tab row and bottom padding from the tab bar tokens', () => {
    // When
    renderAt('/m/sample');

    // Then
    const navigation = screen.getByRole('navigation');
    expect(navigation).toHaveClass('border-t-(length:--spacing-tab-bar-rim)', 'pb-tab-bar-inset');
    expect(navigation.firstElementChild).toHaveClass('h-tab-bar');
  });

  it('should be hidden at desktop widths', () => {
    // When
    renderAt('/m/sample');

    // Then
    expect(screen.getByRole('navigation')).toHaveClass('lg:hidden');
    expect(screen.getByRole('navigation')).not.toHaveClass('hidden');
  });
});
