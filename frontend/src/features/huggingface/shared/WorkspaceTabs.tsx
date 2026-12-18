import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';

export interface WorkspaceTab {
  value: string;
  label: string;
  icon: LucideIcon;
  count?: ReactNode;
}

/** Equal-width tabs fill the whole available space; narrow screens scroll, not wrap. */
export default function WorkspaceTabs({ tabs, label = 'Resource sections' }: { tabs: WorkspaceTab[]; label?: string }) {
  return <div className="w-full min-w-0 overflow-x-auto rounded-lg border bg-card">
    <TabsList aria-label={label} className="!flex !h-auto !w-full min-w-max items-stretch gap-1 rounded-none bg-transparent p-1.5">
      {tabs.map(({ value, label: title, icon: Icon, count }) => (
        <TabsTrigger key={value} value={value}
          className="!flex-1 shrink-0 min-w-[116px] h-10 gap-2 whitespace-nowrap px-3 text-xs sm:text-sm font-medium
            rounded-md border border-transparent text-muted-foreground
            hover:bg-muted/60 hover:text-foreground
            data-[state=active]:border-primary/25 data-[state=active]:bg-primary/10 data-[state=active]:text-primary
            data-[state=active]:shadow-none dark:data-[state=active]:bg-primary/15">
          <Icon className="size-4 shrink-0" /> <span>{title}</span>
          {count != null && <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums leading-none">{count}</span>}
        </TabsTrigger>
      ))}
    </TabsList>
  </div>;
}
