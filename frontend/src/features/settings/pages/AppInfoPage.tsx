import { Info, Tag, AppWindow } from 'lucide-react';
import { APP_CONFIG } from '@/config/appConfig';
import SettingsLayout from '../components/SettingsLayout';
import SettingsInfoRow from '../components/SettingsInfoRow';
import type { SettingsPageProps } from '../settings.types';

export default function AppInfoPage({ section }: SettingsPageProps) {
  return (
    <SettingsLayout section={section}>
      <dl className="bg-card w-full divide-y rounded-xl border">
        <SettingsInfoRow icon={AppWindow} label="Application name" value={APP_CONFIG.name} color="text-blue-600 dark:text-blue-400" />
        <SettingsInfoRow icon={Tag} label="Version" value={APP_CONFIG.version} color="text-emerald-600 dark:text-emerald-400" />
        <SettingsInfoRow icon={Info} label="Description" value={APP_CONFIG.description} color="text-indigo-600 dark:text-indigo-400" />
      </dl>
    </SettingsLayout>
  );
}
