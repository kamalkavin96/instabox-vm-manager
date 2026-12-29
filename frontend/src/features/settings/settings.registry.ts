import { Info, UserRound, KeyRound, ShieldCheck, Palette } from 'lucide-react';
import AppInfoPage from './pages/AppInfoPage';
import AccountInfoPage from './pages/AccountInfoPage';
import ApiKeysPage from './pages/ApiKeysPage';
import SecurityAuditPage from './pages/SecurityAuditPage';
import AppearancePage from './pages/AppearancePage';
import type { SettingsSection } from './settings.types';

// A new settings feature needs only a page and one registry entry.
export const settingsSections: readonly SettingsSection[] = [
  {
    id: 'app-info', title: 'App info', description: 'Application name, version and description.',
    icon: Info, color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400', page: AppInfoPage,
  },
  {
    id: 'account-info', title: 'Account info', description: 'Your Google account and administrator information.',
    icon: UserRound, color: 'bg-violet-500/10 text-violet-600 dark:text-violet-400', page: AccountInfoPage,
  },
  {
    id: 'api-keys', title: 'API keys', description: 'Create and revoke scoped integration keys.',
    icon: KeyRound, color: 'bg-amber-500/10 text-amber-700 dark:text-amber-400', page: ApiKeysPage,
  },
  {
    id: 'security-audit', title: 'Security audit', description: 'Review authentication, credential and API activity.',
    icon: ShieldCheck, color: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400', page: SecurityAuditPage,
  },
  {
    id: 'appearance', title: 'Appearance', description: 'Choose a light, dark or system theme.',
    icon: Palette, color: 'bg-pink-500/10 text-pink-600 dark:text-pink-400', page: AppearancePage,
  },
];
