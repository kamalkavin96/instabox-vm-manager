import { AppWindow, Bookmark, CalendarClock, Wrench } from 'lucide-react';
import type { NavigationGroup } from '@/components/layout/sidebar/sidebar.types';

export const toolsNavigation: NavigationGroup = {
  id: 'tools',
  title: 'Tools',
  icon: Wrench,
  kind: 'workspace',
  basePath: '/tools',
  items: [
    { id: 'my-apps', title: 'My Apps', path: '/tools/apps', icon: AppWindow },
    { id: 'useful-apps', title: 'Useful Apps', path: '/tools/useful-apps', icon: Bookmark },
    { id: 'job-manager', title: 'Job Manager', path: '/tools/job-manager', icon: CalendarClock },
  ],
};
