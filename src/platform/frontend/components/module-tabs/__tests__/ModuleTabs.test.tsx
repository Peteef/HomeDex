import { render, screen, within } from '@testing-library/react';
import { ChartLine, List } from 'lucide-react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ModuleTabs } from '../ModuleTabs.tsx';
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

const renderAt = (path: string, logCount = 0) => {
  const { container } = render(
    <MemoryRouter initialEntries={[path]}>
      <div>
        <ModuleTabs label="Views" tabs={tabsWithLogCount(logCount)} />
      </div>
    </MemoryRouter>,
  );

  return {
    container,
    tabList: within(container).getByRole('navigation', { name: 'Views' }),
  };
};

const mobileTabBar = (): HTMLElement => {
  const tabBar = screen
    .getAllByRole('navigation', { name: 'Views' })
    .find((navigation) => navigation.parentElement === document.body);

  if (tabBar === undefined) {
    throw new Error('The mobile tab bar is not in the document body.');
  }

  return tabBar;
};

const linkTexts = (navigation: HTMLElement): (string | null)[] =>
  within(navigation)
    .getAllByRole('link')
    .map((link) => link.textContent);

describe('ModuleTabs', () => {
  it('should mark the tab of the current route with aria-current', () => {
    // When
    renderAt('/m/sample/log');

    // Then
    const logLinks = screen.getAllByRole('link', { name: 'Log' });
    expect(logLinks).toHaveLength(2);

    logLinks.forEach((link) => {
      expect(link).toHaveAttribute('aria-current', 'page');
    });

    expect(screen.getByRole('link', { name: 'All samples' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Samples' })).not.toHaveAttribute('aria-current');
  });

  it('should mark only the root tab with aria-current when the root route is open', () => {
    // When
    renderAt('/m/sample');

    // Then
    expect(screen.getByRole('link', { name: 'All samples' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    expect(screen.getByRole('link', { name: 'Samples' })).toHaveAttribute('aria-current', 'page');

    screen.getAllByRole('link', { name: 'Log' }).forEach((link) => {
      expect(link).not.toHaveAttribute('aria-current');
    });
  });

  it('should link each tab to its path', () => {
    // When
    renderAt('/m/sample');

    // Then
    expect(screen.getByRole('link', { name: 'All samples' })).toHaveAttribute('href', '/m/sample');
    expect(screen.getByRole('link', { name: 'Samples' })).toHaveAttribute('href', '/m/sample');

    screen.getAllByRole('link', { name: 'Log' }).forEach((link) => {
      expect(link).toHaveAttribute('href', '/m/sample/log');
    });
  });

  it('should show a badge with its screen-reader label when the count is above 0 and the tab is not active', () => {
    // When
    const { tabList } = renderAt('/m/sample', 3);

    // Then
    expect(within(tabList).getByRole('link', { name: 'Log, 3 new' })).toHaveTextContent(
      /^Log3, 3 new$/,
    );

    expect(within(mobileTabBar()).getByRole('link', { name: 'Log, 3 new' })).toHaveTextContent(
      /^3Log, 3 new$/,
    );
  });

  it('should leave the badge out when the count is 0', () => {
    // When
    renderAt('/m/sample', 0);

    // Then
    screen.getAllByRole('link', { name: 'Log' }).forEach((link) => {
      expect(link).toHaveTextContent(/^Log$/);
    });
  });

  it('should leave the badge out on the active tab', () => {
    // When
    renderAt('/m/sample/log', 3);

    // Then
    screen.getAllByRole('link', { name: 'Log' }).forEach((link) => {
      expect(link).toHaveTextContent(/^Log$/);
    });
  });

  it('should show the short label in the mobile tab bar when given', () => {
    // When
    const { tabList } = renderAt('/m/sample');

    // Then
    expect(linkTexts(mobileTabBar())).toEqual(['Samples', 'Log']);
    expect(linkTexts(tabList)).toEqual(['All samples', 'Log']);
  });

  it('should render the mobile tab bar into the document body', () => {
    // When
    const { container, tabList } = renderAt('/m/sample');

    // Then
    expect(container).not.toContainElement(mobileTabBar());
    expect(container).toContainElement(tabList);
  });

  it('should hide the mobile tab bar at desktop widths and the tab list at phone widths', () => {
    // When
    const { tabList } = renderAt('/m/sample');

    // Then
    expect(mobileTabBar()).toHaveClass('lg:hidden');
    expect(mobileTabBar()).not.toHaveClass('hidden');
    expect(tabList).toHaveClass('hidden', 'lg:block');
  });
});
