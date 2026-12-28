import { useMemo, useState } from 'react';

import {
  Container,
  HardDrive,
  AlertCircle,
  Plus,
  Gauge,
  Activity,
  List,
} from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import { Tabs, TabsContent } from '@/components/ui/tabs';

import DockerResourceTabs from './DockerResourceTabs';
import DockerFilters from './DockerFilters';
import DockerHeaderActions from './DockerHeaderActions';
import DockerManagementDialog from './DockerManagementDialog';
import DockerContainerConsole from './DockerContainerConsole';
import DockerResourceWorkspace from './workspace/DockerResourceWorkspace';
import DockerLiveDashboard from './workspace/DockerLiveDashboard';

import DockerContainersTable from './tables/DockerContainersTable';
import DockerImagesTable from './tables/DockerImagesTable';
import DockerVolumesTable from './tables/DockerVolumesTable';
import DockerNetworksTable from './tables/DockerNetworksTable';

import {
  useGetDockerFleetQuery,
  useSyncDockerResourcesMutation,
} from '../services/dockerApi';

import { useDockerFilters } from '../hooks/useDockerFilters';

import {
  EMPTY_DOCKER_FLEET,
} from '../constants/docker.constants';

import {
  buildDockerMachineOptions,
  getDockerError,
  getContainerState,
} from '../utils/docker.utils';

import type { DockerResourceType, DockerManagementTarget } from '../types/docker.types';

interface Props {
  machineId?: string;
  embedded?: boolean;
}

export default function DockerExplorer({
  machineId,
  embedded = false,
}: Readonly<Props>) {
  const [containerView, setContainerView] = useState<'inventory' | 'dashboard'>('inventory');
  const [managementTarget, setManagementTarget] = useState<DockerManagementTarget | null>(null);
  const { currentData, error, isLoading, isFetching, isError, refetch } =
    useGetDockerFleetQuery(machineId, {
      // Inventory is a saved snapshot; remote synchronization is explicit.
      refetchOnFocus: false,
      refetchOnReconnect: false,

      refetchOnMountOrArgChange: true,
    });

  const [syncDocker, { isLoading: isSyncing }] =
    useSyncDockerResourcesMutation();

  const fleet = currentData ?? EMPTY_DOCKER_FLEET;

  const loading = isLoading || (isFetching && !currentData);

  const machineOptions = useMemo(
    () => buildDockerMachineOptions(fleet),
    [fleet]
  );

  const {
    activeTab,
    filters,
    scopedFleet,
    filteredFleet,
    counts,
    selectedMachineId,
    hasActiveFilters,
    updateFilter,
    changeTab,
    resetFilters,
  } = useDockerFilters(fleet, machineId);

  const statistics = useMemo(() => {
    let running = 0;
    let stopped = 0;
    let paused = 0;
    let restarting = 0;

    for (const container of scopedFleet.containers) {
      const state = getContainerState(container);

      if (state === 'running') running++;
      if (state === 'stopped') stopped++;
      if (state === 'paused') paused++;
      if (state === 'restarting') restarting++;
    }

    return {
      running,
      stopped,
      paused,
      restarting,
    };
  }, [scopedFleet.containers]);

  const visibleCount = filteredFleet[activeTab].length;

  const totalCount = counts[activeTab];

  async function handleSync() {
    try {
      const response = await syncDocker(selectedMachineId).unwrap();

      // Fleet synchronization

      if ('total' in response) {
        if (response.total === 0) {
          toast.info('No machines available.');

          return;
        }

        const message =
          `Synced: ${response.synced}, ` +
          `Offline: ${response.offline}, ` +
          `Failed: ${response.failed}, ` +
          `Other: ${response.other}`;

        if (response.failed > 0 || response.offline > 0 || response.other > 0) {
          toast.warning(message);
        } else {
          toast.success(message);
        }

        return;
      }

      // Single machine synchronization

      switch (response.state) {
        case 'SYNCED':
          toast.success('Docker resources synchronized successfully.');

          break;

        case 'SYNCING':
          toast.info('Docker synchronization is already running.');

          break;

        case 'BUSY':
          toast.warning('SSH session capacity reached. Retry synchronization shortly.');

          break;

        case 'OFFLINE':
          toast.warning('Machine SSH connection is unavailable.');

          break;

        case 'FAILED':
          toast.error('Docker synchronization failed.');

          break;

        case 'NOT_FOUND':
          toast.error('Machine not found.');

          break;

        default:
          toast.warning('Docker synchronization status is unknown.');
      }
    } catch (error) {
      toast.error(
        getDockerError(error, 'Failed to synchronize Docker resources.')
      );
    }
  }

  const headerActions = (
    <div className="flex flex-wrap items-center gap-1">
    <DockerHeaderActions
      fetching={isFetching}
      syncing={isSyncing}
      onRefresh={() => void refetch()}
      onSync={() => void handleSync()}
    />
    <Button type="button" size="sm" className="h-7 px-2 text-xs" variant="outline" onClick={() => setManagementTarget({ kind: 'engine', action: 'overview' })}>
      <Gauge className="size-3.5 text-primary" /> Engine
    </Button>
    <Button type="button" size="sm" className="h-7 px-2 text-xs" variant="outline" onClick={() => setManagementTarget({ kind: 'engine', action: 'usage' })}>
      <HardDrive className="size-3.5 text-primary" /> Disk
    </Button>
    <Button type="button" size="sm" className="h-7 px-2 text-xs" onClick={() => setManagementTarget({ kind: activeTab, action: activeTab === 'images' ? 'pull' : 'create' })}>
      <Plus className="size-4" />{activeTab === 'images' ? 'Pull' : activeTab === 'containers' ? 'Create' : activeTab === 'networks' ? 'Create' : 'Create'}
    </Button>
    </div>
  );

  const tableProps = {
    loading,
    hideMachineColumn: Boolean(machineId),
    hasActiveFilters,
    onAction: setManagementTarget,
  };

  const showTables = !isError || Boolean(currentData);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      <div className="mb-1.5 flex shrink-0 flex-wrap items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <Container className="size-5 shrink-0 text-primary" />
          <h2 className={embedded ? 'text-sm font-semibold' : 'text-lg font-semibold'}>{embedded ? 'Docker resources' : 'Docker'}</h2>
        </div>
        {headerActions}
      </div>
      <Tabs
        value={activeTab}
        onValueChange={(value) => changeTab(value as DockerResourceType)}
        className="flex min-h-0 min-w-0 flex-1 flex-col gap-0"
      >
        <div className="flex shrink-0 min-w-0 items-center gap-2 border-b">
          <div className="min-w-0 flex-1"><DockerResourceTabs counts={counts} loading={loading} /></div>
          {activeTab === 'containers' && <div className="flex shrink-0 items-center gap-0.5 rounded-md border p-0.5">
            <Button size="sm" className="h-6 px-2 text-[11px]" variant={containerView === 'inventory' ? 'secondary' : 'ghost'} onClick={() => setContainerView('inventory')} title="Container inventory"><List className="size-3.5" /><span className="hidden sm:inline">List</span></Button>
            <Button size="sm" className="h-6 px-2 text-[11px]" variant={containerView === 'dashboard' ? 'secondary' : 'ghost'} onClick={() => setContainerView('dashboard')} title="Live dashboard"><Activity className="size-3.5" /><span className="hidden sm:inline">Live</span></Button>
          </div>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
          <div className="min-w-0 flex-1"><DockerFilters activeTab={activeTab} filters={filters} machines={machineOptions} hideMachineFilter={Boolean(machineId)} hasActiveFilters={hasActiveFilters} onChange={updateFilter} onReset={resetFilters} /></div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span className="whitespace-nowrap tabular-nums"><strong className="text-foreground">{loading ? '—' : visibleCount}</strong> / {loading ? '—' : totalCount}</span>
            {activeTab === 'containers' && <>
              <span title="Running" className="flex items-center gap-1 whitespace-nowrap"><span className="size-1.5 rounded-full bg-emerald-500"/>{statistics.running} Running</span>
              <span title="Stopped" className="flex items-center gap-1 whitespace-nowrap"><span className="size-1.5 rounded-full bg-red-500"/>{statistics.stopped} Stopped</span>
              {statistics.paused>0&&<span className="flex items-center gap-1 whitespace-nowrap"><span className="size-1.5 rounded-full bg-amber-500"/>{statistics.paused} Paused</span>}
              {statistics.restarting>0&&<span className="flex items-center gap-1 whitespace-nowrap"><span className="size-1.5 rounded-full bg-blue-500"/>{statistics.restarting} Restarting</span>}
            </>}
          </div>
        </div>
        <div className="h-0.5 shrink-0 overflow-hidden rounded-full">
          {(isFetching || isSyncing) && <div className="h-full w-1/3 animate-pulse bg-primary"/>}
        </div>
        {/* Error state */}
        {isError && (
          <div
            role="alert"
            className="border-destructive/20 bg-destructive/5 mb-1.5 flex shrink-0
              items-center gap-2 rounded-md border p-2"
          >
            <AlertCircle className="text-destructive size-5 shrink-0" />

            <div className="min-w-0 flex-1">
              <p className="text-destructive text-sm font-semibold">
                Failed to load Docker resources
              </p>

              <p className="text-muted-foreground text-xs">
                {getDockerError(
                  error,
                  'Check the backend connection and try again.'
                )}
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              Retry
            </Button>
          </div>
        )}

        {showTables && (
          <>
            <TabsContent
              value="containers"
              className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col
                overflow-hidden"
            >
              {containerView === 'dashboard' && activeTab === 'containers' ? (
                <DockerLiveDashboard containers={scopedFleet.containers} fixedMachineId={selectedMachineId}
                  allowedContainerKeys={filters.searchQuery.trim() || filters.stateFilter !== 'ALL' ? filteredFleet.containers.map(c => c.machineId + ':' + c.containerId) : undefined}
                  onAction={setManagementTarget} />
              ) : (
                <DockerContainersTable containers={filteredFleet.containers} {...tableProps} />
              )}
            </TabsContent>

            <TabsContent
              value="images"
              className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col
                overflow-hidden"
            >
              <DockerImagesTable
                images={filteredFleet.images}
                {...tableProps}
              />
            </TabsContent>

            <TabsContent
              value="volumes"
              className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col
                overflow-hidden"
            >
              <DockerVolumesTable
                volumes={filteredFleet.volumes}
                {...tableProps}
              />
            </TabsContent>

            <TabsContent
              value="networks"
              className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col
                overflow-hidden"
            >
              <DockerNetworksTable
                networks={filteredFleet.networks}
                {...tableProps}
              />
            </TabsContent>
          </>
        )}
      </Tabs>
      {managementTarget && (managementTarget.kind !== 'engine' && ['workspace', 'files', 'stats'].includes(managementTarget.action) ? (
        <DockerResourceWorkspace key={managementTarget.machineId + ':' + managementTarget.resourceId + ':' + managementTarget.action + ':' + (managementTarget.initialPath ?? '')}
          target={managementTarget} fleet={fleet} onAction={setManagementTarget} onClose={() => setManagementTarget(null)} />
      ) : managementTarget.kind === 'containers' && ['logs', 'terminal'].includes(managementTarget.action) ? (
        <DockerContainerConsole key={managementTarget.machineId + ':' + managementTarget.resourceId + ':' + managementTarget.action}
          target={managementTarget} onClose={() => setManagementTarget(null)} />
      ) : (
        <DockerManagementDialog target={managementTarget} fixedMachineId={machineId}
          initialMachineId={selectedMachineId} fleet={fleet} onClose={() => setManagementTarget(null)} />
      ))}
    </div>
  );
}
