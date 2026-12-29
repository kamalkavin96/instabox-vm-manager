import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';

export interface SettingsSection {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  page: ComponentType<SettingsPageProps>;
}

export interface SettingsPageProps {
  section: SettingsSection;
}
