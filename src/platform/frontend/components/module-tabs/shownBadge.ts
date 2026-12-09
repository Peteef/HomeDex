import type { ModuleTab, ModuleTabBadge } from './types.ts';

export const shownBadge = (tab: ModuleTab, current: boolean): ModuleTabBadge | null => {
  if (current || tab.badge === undefined || tab.badge.count <= 0) {
    return null;
  }

  return tab.badge;
};
