import type { LucideIcon } from 'lucide-react';

export interface ModuleTabBadge {
  count: number;
  label: string;
}

export interface ModuleTab {
  to: string;
  label: string;
  // The bottom bar's tabs are one line high, so the bar's label must fit on one line.
  shortLabel?: string;
  icon: LucideIcon;
  badge?: ModuleTabBadge;
}
