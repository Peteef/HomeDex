import { NavLink } from 'react-router';
import { CountPill } from './CountPill.tsx';
import { shownBadge } from './shownBadge.ts';
import type { ModuleTab } from './types.ts';

const TAB_CLASSES =
  'focus-visible:outline-dex-ink -mb-px inline-flex min-h-11 items-center border-b-3 text-lg font-extrabold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

const CURRENT_TAB_CLASSES = 'border-dex-red text-dex-ink';
const OTHER_TAB_CLASSES = 'text-dex-ink-muted hover:text-dex-ink border-transparent';

const tabClasses = ({ isActive }: { isActive: boolean }): string =>
  `${TAB_CLASSES} ${isActive ? CURRENT_TAB_CLASSES : OTHER_TAB_CLASSES}`;

const tabContent =
  (tab: ModuleTab) =>
  ({ isActive }: { isActive: boolean }) => {
    const badge = shownBadge(tab, isActive);

    return (
      <>
        {tab.label}
        {badge !== null && (
          <>
            <span className="ml-2">
              <CountPill count={badge.count} />
            </span>
            <span className="sr-only">, {badge.label}</span>
          </>
        )}
      </>
    );
  };

export interface TitleTabsProps {
  label: string;
  tabs: ModuleTab[];
}

export const TitleTabs = ({ label, tabs }: TitleTabsProps) => (
  <nav aria-label={label} className="hidden lg:block">
    <ul className="border-dex-line flex gap-6 border-b">
      {tabs.map((tab) => (
        <li key={tab.to}>
          <NavLink to={tab.to} end className={tabClasses}>
            {tabContent(tab)}
          </NavLink>
        </li>
      ))}
    </ul>
  </nav>
);
