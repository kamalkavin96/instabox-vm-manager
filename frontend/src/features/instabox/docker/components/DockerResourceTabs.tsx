import { TabsList, TabsTrigger } from '@/components/ui/tabs';

import { DOCKER_TABS } from '../constants/docker.constants';

import type { DockerResourceType } from '../types/docker.types';

interface Props {
  counts: Record<DockerResourceType, number>;
  loading?: boolean;
}

export default function DockerResourceTabs({
  counts,
  loading = false,
}: Readonly<Props>) {
  return (
    <div className="border-border shrink-0 overflow-x-auto border-b">
      <TabsList
        className="h-11 w-max justify-start gap-5 rounded-none bg-transparent
          p-0"
      >
        {DOCKER_TABS.map((tab) => {
          const Icon = tab.icon;

          return (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="group text-muted-foreground
                data-[state=active]:text-primary
                data-[state=active]:after:bg-primary relative h-full flex-none
                gap-2 rounded-none border-0 bg-transparent px-2 text-xs
                font-medium shadow-none after:absolute after:inset-x-0
                after:bottom-0 after:h-0.5 after:bg-transparent
                data-[state=active]:bg-transparent
                data-[state=active]:shadow-none
                dark:data-[state=active]:bg-transparent"
            >
              <Icon className="size-4" />

              {tab.label}

              <span
                className="bg-muted text-muted-foreground
                  group-data-[state=active]:text-primary rounded-sm px-1.5
                  py-0.5 font-mono text-[10px] font-semibold"
              >
                {loading ? '-' : counts[tab.value]}
              </span>
            </TabsTrigger>
          );
        })}
      </TabsList>
    </div>
  );
}
