import { ModulePage, ModuleTabs } from '#platform/frontend';
import type { ModuleTab } from '#platform/frontend';
import { ChartLine, List } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Outlet } from 'react-router';
import { useText } from './locales/index.ts';
import { VIEW_PATHS, VIEWS } from './views.ts';
import type { View } from './views.ts';

const VIEW_ICONS: Record<View, LucideIcon> = {
  chart: ChartLine,
  entries: List,
};

export const ModuleLayout = () => {
  const text = useText('layout');

  const tabs = VIEWS.map((view): ModuleTab => ({
    to: VIEW_PATHS[view],
    label: text.tabs[view],
    icon: VIEW_ICONS[view],
  }));

  return (
    <ModulePage title={text.title} wide>
      <ModuleTabs label={text.tabs.label} tabs={tabs} />
      <Outlet />
    </ModulePage>
  );
};
