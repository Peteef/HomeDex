import type { LucideIcon } from 'lucide-react';

export interface ModuleTabBadge {
  count: number;
  label: string;
}

export interface ModuleTab {
  to: string;
  label: string;
  // The mobile tab bar has room for one line of label under the icon, so the bar's label must fit on
  // one line.
  shortLabel?: string;
  icon: LucideIcon;
  badge?: ModuleTabBadge;
}
