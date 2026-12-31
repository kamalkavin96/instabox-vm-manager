import { LayoutDashboard, Network, Cpu, Settings2, Activity } from 'lucide-react';
import ServiceLiveMetrics from './ServiceLiveMetrics';

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import ManagedResourceTab, { RESOURCE_TABS } from './ManagedResourceTab';
import { resourceKinds } from '../utils/managedResources.utils';

import {
  ServiceOverview,
  ServiceConnection,
  ServiceResources,
  ServiceConfiguration,
} from './ServiceInformation';

import type {
  AivenService,
  AivenServiceDetailsTab,
} from '../types/aivenService.types';

interface ServiceWorkspaceTabsProps {
  service: AivenService;

  activeTab: AivenServiceDetailsTab;

  onTabChange: (tab: AivenServiceDetailsTab) => void;
}

const SERVICE_TABS = [
  {
    value: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
  },

  {
    value: 'connection',
    label: 'Connection',
    icon: Network,
  },

  {
    value: 'resources',
    label: 'Resources',
    icon: Cpu,
  },

  {
    value: 'metrics',
    label: 'Metrics',
    icon: Activity,
  },

  {
    value: 'configuration',
    label: 'Configuration',
    icon: Settings2,
  },
] as const;

export default function ServiceWorkspaceTabs({
  service,

  activeTab,

  onTabChange,
}: ServiceWorkspaceTabsProps) {
  const kinds = resourceKinds(service.serviceType);
  const tabs = [...SERVICE_TABS, ...kinds.map(kind => RESOURCE_TABS[kind])];
  const selectedTab = tabs.some(tab => tab.value === activeTab) ? activeTab : 'overview';
  return (
    <Tabs
      value={selectedTab}

      onValueChange={(value) => {
        const tab = tabs.find((item) => item.value === value);

        if (tab) {
          onTabChange(tab.value);
        }
      }}

      className="flex min-h-0 min-w-0 flex-1 flex-col gap-0 overflow-hidden"
    >
      {/* FIXED TAB NAVIGATION */}

      <div className="bg-background shrink-0 overflow-x-auto border-b">
        <TabsList
          className="h-auto w-max min-w-full justify-start gap-1 rounded-none
            bg-transparent p-0"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <TabsTrigger
                key={tab.value}

                value={tab.value}

                className="text-muted-foreground hover:bg-muted/30
                  hover:text-foreground data-[state=active]:border-primary
                  data-[state=active]:text-primary h-10 flex-none gap-2
                  rounded-none border-0 border-b-2 border-transparent
                  bg-transparent px-4 text-xs font-medium shadow-none
                  data-[state=active]:bg-transparent
                  data-[state=active]:shadow-none
                  dark:data-[state=active]:bg-transparent"
              >
                <Icon className={"size-4 shrink-0 " + ("color" in tab ? tab.color : "")} />

                {tab.label}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </div>

      {/* SCROLLABLE WORKSPACE */}

      <div
        className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto
          py-3"
      >
        {/* OVERVIEW */}

        <TabsContent value="overview" className="mt-0 min-w-0 outline-none">
          <ServiceOverview service={service} />
        </TabsContent>

        {/* CONNECTION */}

        <TabsContent value="connection" className="mt-0 min-w-0 outline-none">
          {activeTab === 'connection' && <ServiceConnection key={service.id} service={service} />}
        </TabsContent>

        {/* RESOURCES */}

        <TabsContent value="resources" className="mt-0 min-w-0 outline-none">
          <ServiceResources service={service} />
        </TabsContent>

        {/* LIVE PROVIDER METRICS */}
        <TabsContent value="metrics" className="mt-0 min-w-0 outline-none">
          {activeTab === 'metrics' && <ServiceLiveMetrics key={service.id} service={service} />}
        </TabsContent>

        {/* CONFIGURATION */}

        <TabsContent
          value="configuration"
          className="mt-0 min-w-0 outline-none"
        >
          <ServiceConfiguration service={service} />
        </TabsContent>

        {kinds.map(kind => (
          <TabsContent key={kind} value={kind} className="mt-0 min-w-0 outline-none">
            {selectedTab === kind && <ManagedResourceTab key={service.id + ':' + kind} service={service} kind={kind} />}
          </TabsContent>
        ))}
      </div>
    </Tabs>
  );
}
