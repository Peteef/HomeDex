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
    titleTabs: within(container).getByRole('navigation', { name: 'Views' }),
  };
};

const bottomBar = (): HTMLElement => {
  const bar = screen
    .getAllByRole('navigation', { name: 'Views' })
    .find((navigation) => navigation.parentElement === document.body);

  if (bar === undefined) {
    throw new Error('The bottom bar is not in the document body.');
  }

  return bar;
};

const linkTexts = (navigation: HTMLElement): (string | null)[] =>
  within(navigation)
    .getAllByRole('link')
    .map((link) => link.textContent);

describe('ModuleTabs', () => {
  it('should mark the tab of the current route as current', () => {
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

  it('should mark only the root tab as current when the root route is open', () => {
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

  it('should show a badge with its screen-reader label when the count is above 0 and the tab is not current', () => {
    // When
    const { titleTabs } = renderAt('/m/sample', 3);

    // Then
    expect(within(titleTabs).getByRole('link', { name: 'Log, 3 new' })).toHaveTextContent(
      /^Log3, 3 new$/,
    );

    expect(within(bottomBar()).getByRole('link', { name: 'Log, 3 new' })).toHaveTextContent(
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

  it('should leave the badge out on the current tab', () => {
    // When
    renderAt('/m/sample/log', 3);

    // Then
    screen.getAllByRole('link', { name: 'Log' }).forEach((link) => {
      expect(link).toHaveTextContent(/^Log$/);
    });
  });

  it('should show the short label in the bottom bar when given', () => {
    // When
    const { titleTabs } = renderAt('/m/sample');

    // Then
    expect(linkTexts(bottomBar())).toEqual(['Samples', 'Log']);
    expect(linkTexts(titleTabs)).toEqual(['All samples', 'Log']);
  });

  it('should render the bottom bar into the document body', () => {
    // When
    const { container, titleTabs } = renderAt('/m/sample');

    // Then
    expect(bottomBar().parentElement).toBe(document.body);
    expect(container).not.toContainElement(bottomBar());
    expect(container).toContainElement(titleTabs);
  });

  it('should hide the bottom bar from desktop widths and the top tabs from phone widths', () => {
    // When
    const { titleTabs } = renderAt('/m/sample');

    // Then
    expect(bottomBar()).toHaveClass('lg:hidden');
    expect(bottomBar()).not.toHaveClass('hidden');
    expect(titleTabs).toHaveClass('hidden', 'lg:block');
  });
});
