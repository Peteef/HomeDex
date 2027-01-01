import { ModulePage, ModuleTabs } from '#platform/frontend';
import type { ModuleTab } from '#platform/frontend';
import { includeIf } from '#platform/shared';
import { CalendarDays, Droplets, Sprout } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { removeExpiredDrafts } from './features/form-drafts/index.ts';
import { isDue, usePlants } from './features/plants/index.ts';
import { useText } from './locales/index.ts';
import { VIEW_PATHS, VIEWS } from './views.ts';
import type { View } from './views.ts';

const VIEW_ICONS: Record<View, LucideIcon> = {
  plants: Sprout,
  today: Droplets,
  calendar: CalendarDays,
};

export const ModuleLayout = () => {
  const text = useText('layout');
  const plants = usePlants();
  const dueCount = plants.data?.plants.filter(isDue).length ?? 0;
  const dueBadge = { count: dueCount, label: text.toWater({ count: dueCount }) };

  useEffect(() => {
    removeExpiredDrafts();
  }, []);

  const tabs = VIEWS.map((view): ModuleTab => ({
    to: VIEW_PATHS[view],
    label: text.tabs[view],
    shortLabel: text.shortTabs[view],
    icon: VIEW_ICONS[view],
    ...includeIf(view === 'today', { badge: dueBadge }),
  }));

  return (
    <ModulePage title={text.title} wide>
      <ModuleTabs label={text.tabs.label} tabs={tabs} />
      <Outlet />
    </ModulePage>
  );
};
