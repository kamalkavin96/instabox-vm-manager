import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { cn } from '@/lib/utils';

import type { Machine } from '../types/machine.types';

import {
  MACHINE_TABS,
  MACHINE_SCROLLABLE_TAB_CLASS,
  MACHINE_FULLSCREEN_TAB_CLASS,
  type MachineTab,
} from '../constants/machine.constants';

import MachineOverviewTab from './tabs/MachineOverviewTab';
import MachineTerminalTab from './tabs/MachineTerminalTab';
import MachineDockerTab from './tabs/MachineDockerTab';
import MachineSoftwareTab from './tabs/MachineSoftwareTab';
import MachinePortsTab from './tabs/MachinePortsTab';
import MachineFilesTab from './tabs/MachineFilesTab';
import MachineMonitoringTab from './tabs/MachineMonitoringTab';
import MachineSettingsTab from './tabs/MachineSettingsTab';
import MachineSecretsTab from './tabs/MachineSecretsTab';
import MachineNotesTab from './tabs/MachineNotesTab';

interface Props {
  machine: Machine;
  activeTab: MachineTab;
  onTabChange: (tab: MachineTab) => void;
}

export default function MachineWorkspaceTabs({
  machine,
  activeTab,
  onTabChange,
}: Readonly<Props>) {
  function handleTabChange(value: string) {
    const selectedTab = MACHINE_TABS.find((tab) => tab.value === value);

    if (selectedTab) {
      onTabChange(selectedTab.value);
    }
  }

  return (
    <Tabs
      key={machine.machineId}

      value={activeTab}

      onValueChange={handleTabChange}

      className="flex min-h-0 min-w-0 flex-1 flex-col gap-0 overflow-hidden"
    >
      {/* Workspace Navigation */}

      <div className="border-border shrink-0 overflow-x-auto border-b">
        <TabsList
          className="h-10 min-w-max justify-start gap-1 rounded-none
            bg-transparent p-0"
        >
          {MACHINE_TABS.map((tab) => {
            const Icon = tab.icon;

            return (
              <TabsTrigger
                key={tab.value}

                value={tab.value}

                className="data-[state=active]:border-primary
                  data-[state=active]:text-primary h-10 flex-none gap-2
                  rounded-none border-0 border-b-2 border-transparent px-3
                  text-xs font-medium shadow-none
                  data-[state=active]:bg-transparent
                  data-[state=active]:shadow-none
                  dark:data-[state=active]:bg-transparent"
              >
                <Icon className={cn('size-4', tab.color)} />

                {tab.label}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </div>

      {/* Overview */}

      <TabsContent value="overview" className={MACHINE_SCROLLABLE_TAB_CLASS}>
        <MachineOverviewTab machine={machine} />
      </TabsContent>

      {/* Terminal */}

      <TabsContent value="terminal" className={MACHINE_FULLSCREEN_TAB_CLASS}>
        <MachineTerminalTab machineId={machine.machineId} machineName={machine.name || machine.machineId} />
      </TabsContent>

      {/* Docker */}

      <TabsContent value="docker" className={MACHINE_FULLSCREEN_TAB_CLASS}>
        <MachineDockerTab machineId={machine.machineId} />
      </TabsContent>

      {/* Software */}

      <TabsContent value="software" className={MACHINE_FULLSCREEN_TAB_CLASS}>
        <MachineSoftwareTab machineId={machine.machineId} />
      </TabsContent>

      {/* Ports */}

      <TabsContent value="ports" className={MACHINE_FULLSCREEN_TAB_CLASS}>
        <MachinePortsTab machineId={machine.machineId} />
      </TabsContent>

      {/* Files */}

      <TabsContent value="files" className={MACHINE_SCROLLABLE_TAB_CLASS}>
        <MachineFilesTab />
      </TabsContent>

      {/* Monitoring */}

      <TabsContent value="monitoring" className={MACHINE_SCROLLABLE_TAB_CLASS}>
        <MachineMonitoringTab machine={machine} />
      </TabsContent>

      {/* Secrets */}

      <TabsContent value="secrets" className={MACHINE_SCROLLABLE_TAB_CLASS}>
        <MachineSecretsTab machine={machine} />
      </TabsContent>

      {/* Notes: keep the draft mounted while switching between VM tabs. */}

      <TabsContent value="notes" forceMount
        className={cn(MACHINE_SCROLLABLE_TAB_CLASS, activeTab !== 'notes' && 'hidden')}>
        <MachineNotesTab machine={machine} active={activeTab === 'notes'} />
      </TabsContent>

      {/* Settings */}

      <TabsContent value="settings" className={MACHINE_SCROLLABLE_TAB_CLASS}>
        <MachineSettingsTab machine={machine} />
      </TabsContent>
    </Tabs>
  );
}
