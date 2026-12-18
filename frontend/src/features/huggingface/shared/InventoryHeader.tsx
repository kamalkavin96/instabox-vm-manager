import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import AppPageHeader from '@/components/common/AppPageHeader';
import { CompactStats } from './InventoryTable';

export default function InventoryHeader({ title, icon: Icon, items, actions, embedded }: {
  title: string; icon: LucideIcon; items: { label: string; value: ReactNode }[]; actions: ReactNode; embedded?: boolean;
}) {
  if (embedded) return <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-card p-3">
    <CompactStats items={items}/><div className="flex flex-wrap items-center gap-2">{actions}</div>
  </div>;
  return <AppPageHeader title={title} icon={<Icon className="size-6 text-blue-500" />} metadata={<CompactStats items={items}/>} actions={actions}/>;
}
