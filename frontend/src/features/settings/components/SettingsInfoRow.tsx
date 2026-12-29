import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export default function SettingsInfoRow({ icon: Icon, label, value, color = 'text-muted-foreground' }: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  color?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5">
      <span className={`bg-muted inline-flex size-9 shrink-0 items-center justify-center rounded-lg ${color}`}>
        <Icon size={17} aria-hidden="true" />
      </span>
      <dt className="min-w-28 flex-1 text-sm font-medium">{label}</dt>
      <dd className="text-muted-foreground min-w-0 break-words text-sm sm:max-w-[65%] sm:text-right">{value}</dd>
    </div>
  );
}
