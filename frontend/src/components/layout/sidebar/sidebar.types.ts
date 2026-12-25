import type { LucideIcon } from 'lucide-react';

export interface NavigationItem {
  id: string;
  title: string;
  path: string;
  end?: boolean;
  icon: LucideIcon;
}

export interface NavigationGroup {
  id: string;
  title: string;
  icon: LucideIcon;
  basePath?: string;
  kind?: 'provider' | 'workspace';
  items: NavigationItem[];
}
