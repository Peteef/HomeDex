import type { LucideIcon } from 'lucide-react';

export interface ModuleTabBadge {
  count: number;
  label: string;
}

export interface ModuleTab {
  to: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  badge?: ModuleTabBadge;
}
