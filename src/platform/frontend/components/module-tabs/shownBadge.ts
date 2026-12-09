import type { ModuleTab, ModuleTabBadge } from './types.ts';

export const shownBadge = (tab: ModuleTab, isActive: boolean): ModuleTabBadge | null => {
  if (isActive || tab.badge === undefined || tab.badge.count <= 0) {
    return null;
  }

  return tab.badge;
};
