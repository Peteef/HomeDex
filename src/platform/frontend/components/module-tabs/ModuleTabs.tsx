import { BottomTabBar } from './BottomTabBar.tsx';
import { TitleTabs } from './TitleTabs.tsx';
import type { ModuleTab } from './types.ts';

export interface ModuleTabsProps {
  label: string;
  tabs: ModuleTab[];
}

// Both forms render, and CSS shows one of them, so the page never jumps when it loads or when a
// window crosses the breakpoint. The hidden one is display: none, out of the accessibility tree.
export const ModuleTabs = ({ label, tabs }: ModuleTabsProps) => (
  <>
    <TitleTabs label={label} tabs={tabs} />
    <BottomTabBar label={label} tabs={tabs} />
  </>
);
