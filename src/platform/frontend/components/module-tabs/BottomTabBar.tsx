import { createPortal } from 'react-dom';
import { NavLink } from 'react-router';
import { CountPill } from './CountPill.tsx';
import { shownBadge } from './shownBadge.ts';
import type { ModuleTab } from './types.ts';

const TAB_CLASSES =
  'focus-visible:outline-dex-ink flex h-full flex-col items-center justify-center gap-1 rounded-2xl text-xs font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2';

const CURRENT_TAB_CLASSES = 'bg-dex-red-soft text-dex-red-text';
const OTHER_TAB_CLASSES = 'text-dex-ink-muted hover:text-dex-ink';

const tabClasses = ({ isActive }: { isActive: boolean }): string =>
  `${TAB_CLASSES} ${isActive ? CURRENT_TAB_CLASSES : OTHER_TAB_CLASSES}`;

const tabContent =
  (tab: ModuleTab) =>
  ({ isActive }: { isActive: boolean }) => {
    const Icon = tab.icon;
    const badge = shownBadge(tab, isActive);

    return (
      <>
        <span className="relative">
          <Icon size={22} aria-hidden />
          {badge !== null && (
            <span className="absolute -top-1.5 left-4">
              <CountPill count={badge.count} />
            </span>
          )}
        </span>
        {tab.shortLabel ?? tab.label}
        {badge !== null && <span className="sr-only">, {badge.label}</span>}
      </>
    );
  };

export interface BottomTabBarProps {
  label: string;
  tabs: ModuleTab[];
}

// The bar follows the whole page, footer included, in the document: it sticks to the bottom of
// the screen, and at the end of the page it sits below the footer instead of covering it. Its
// height above the safe area is the tab-bar spacing token, which the undo notice clears.
export const BottomTabBar = ({ label, tabs }: BottomTabBarProps) =>
  createPortal(
    <nav
      aria-label={label}
      className="bg-dex-glass border-dex-rim sticky bottom-0 z-10 border-t px-[max(0.75rem,env(safe-area-inset-right))] pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="h-tab-bar mx-auto flex max-w-md gap-2 py-2">
        {tabs.map((tab) => (
          <li key={tab.to} className="flex-1">
            <NavLink to={tab.to} end className={tabClasses}>
              {tabContent(tab)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>,
    document.body,
  );
