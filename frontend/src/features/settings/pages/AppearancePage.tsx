import { Sun, Moon, Monitor, Check } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import SettingsLayout from '../components/SettingsLayout';
import type { SettingsPageProps } from '../settings.types';

const themes = [
  { id: 'light', label: 'Light', description: 'Use the light color scheme.', icon: Sun, color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  { id: 'dark', label: 'Dark', description: 'Use the dark color scheme.', icon: Moon, color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' },
  { id: 'system', label: 'System', description: 'Follow your device preference.', icon: Monitor, color: 'bg-teal-500/10 text-teal-600 dark:text-teal-400' },
] as const;

export default function AppearancePage({ section }: SettingsPageProps) {
  const { theme, setTheme } = useTheme();
  return (
    <SettingsLayout section={section}>
      <fieldset className="bg-card divide-y rounded-xl border">
        <legend className="sr-only">Application theme</legend>
        {themes.map(({ id, label, description, icon: Icon, color }) => (
          <label key={id} className="hover:bg-muted/50 flex cursor-pointer items-center gap-4 px-4 py-4 sm:px-5">
            <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg ${color}`}><Icon size={20} aria-hidden="true" /></span>
            <span className="flex-1">
              <span className="block text-sm font-medium">{label}</span>
              <span className="text-muted-foreground block text-xs sm:text-sm">{description}</span>
            </span>
            {theme === id && <Check size={18} className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />}
            <input type="radio" name="settings-theme" value={id} checked={theme === id} onChange={() => setTheme(id)} className="size-4 shrink-0 accent-primary" />
          </label>
        ))}
      </fieldset>
    </SettingsLayout>
  );
}
