import { DesktopTabs } from './DesktopTabs.tsx';
import { PhoneTabBar } from './PhoneTabBar.tsx';
import type { ModuleTab } from './types.ts';

export interface ModuleTabsProps {
  label: string;
  tabs: ModuleTab[];
}

// Both forms render and CSS shows one, so the breakpoint lives only in Tailwind (lg), not in a
// JavaScript media query. The hidden one is display: none, out of the accessibility tree.
export const ModuleTabs = ({ label, tabs }: ModuleTabsProps) => (
  <>
    <DesktopTabs label={label} tabs={tabs} />
    <PhoneTabBar label={label} tabs={tabs} />
  </>
);
