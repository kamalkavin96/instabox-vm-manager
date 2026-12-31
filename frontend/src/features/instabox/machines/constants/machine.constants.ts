import {
  LayoutDashboard,
  Terminal,
  Container,
  Network,
  FolderOpen,
  Activity,
  Settings,
  KeyRound,
  StickyNote as NotesIcon,
  Package as SoftwareIcon,
} from 'lucide-react';

export const MACHINE_TABS = [
  {
    value: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    color: 'text-primary',
  },

  {
    value: 'terminal',
    label: 'Terminal',
    icon: Terminal,
    color: 'text-emerald-600 dark:text-emerald-400',
  },

  {
    value: 'docker',
    label: 'Docker',
    icon: Container,
    color: 'text-blue-600 dark:text-blue-400',
  },

  {
    value: 'software',
    label: 'Software',
    icon: SoftwareIcon,
    color: 'text-indigo-600 dark:text-indigo-400',
  },

  {
    value: 'ports',
    label: 'Ports',
    icon: Network,
    color: 'text-violet-600 dark:text-violet-400',
  },

  {
    value: 'files',
    label: 'Files',
    icon: FolderOpen,
    color: 'text-amber-600 dark:text-amber-400',
  },

  {
    value: 'monitoring',
    label: 'Monitoring',
    icon: Activity,
    color: 'text-cyan-600 dark:text-cyan-400',
  },

  {
    value: 'secrets',
    label: 'Secrets',
    icon: KeyRound,
    color: 'text-amber-600 dark:text-amber-400',
  },

  {
    value: 'notes',
    label: 'Notes',
    icon: NotesIcon,
    color: 'text-amber-600 dark:text-amber-400',
  },

  {
    value: 'settings',
    label: 'Settings',
    icon: Settings,
    color: 'text-muted-foreground',
  },
] as const;

export type MachineTab = (typeof MACHINE_TABS)[number]['value'];

export const DEFAULT_MACHINE_TAB: MachineTab = 'overview';

export const MACHINE_LIST_PATH = '/instabox/machines';

export const MACHINE_SCROLLABLE_TAB_CLASS = `
    mt-3 min-h-0 min-w-0 flex-1
    overflow-y-auto
`;

export const MACHINE_FULLSCREEN_TAB_CLASS = `
    mt-3 min-h-0 min-w-0 flex-1
    overflow-hidden
`;
