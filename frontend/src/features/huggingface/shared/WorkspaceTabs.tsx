import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';

export interface WorkspaceTab {
  value: string;
  label: string;
  icon: LucideIcon;
  count?: ReactNode;
}

/** Default workspace tabs retain equal widths; compact detail tabs wrap naturally. */
export default function WorkspaceTabs({ tabs, label = 'Resource sections', compact = false }: { tabs: WorkspaceTab[]; label?: string; compact?: boolean }) {
  return <div className="w-full min-w-0 overflow-x-auto rounded-lg border bg-card">
    <TabsList aria-label={label} className={compact ? '!flex !h-auto !w-full min-w-0 flex-wrap !justify-start items-center gap-1 rounded-none bg-transparent p-1.5' : '!flex !h-auto !w-full min-w-max items-stretch gap-1 rounded-none bg-transparent p-1.5'}>
      {tabs.map(({ value, label: title, icon: Icon, count }) => (
        <TabsTrigger key={value} value={value}
          className={`${compact ? '!flex-none !h-9 min-w-0 gap-1.5 px-2.5' : '!flex-1 shrink-0 min-w-[116px] h-10 gap-2 px-3'} whitespace-nowrap text-xs sm:text-sm font-medium
            rounded-md border border-transparent text-muted-foreground
            hover:bg-muted/60 hover:text-foreground
            data-[state=active]:border-primary/25 data-[state=active]:bg-primary/10 data-[state=active]:text-primary
            data-[state=active]:shadow-none dark:data-[state=active]:bg-primary/15`}>
          <Icon className="size-4 shrink-0" /> <span>{title}</span>
          {count != null && <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums leading-none">{count}</span>}
        </TabsTrigger>
      ))}
    </TabsList>
  </div>;
}
