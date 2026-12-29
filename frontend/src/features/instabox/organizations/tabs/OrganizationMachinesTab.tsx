import { Server, RefreshCw, ArrowRight, AlertCircle } from 'lucide-react';

import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

import { cn } from '@/lib/utils';

import OrganizationSection from '../components/OrganizationSection';

import MachineStatusBadge from '../../machines/components/MachineStatusBadge';

import { useGetMachinesQuery } from '../../machines/services/machineApi';

import type { OrganizationTabProps } from '../types/organizationWorkspace.types';

export default function OrganizationMachinesTab({
  organization,
}: Readonly<OrganizationTabProps>) {
  const {
    data: machines = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetMachinesQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const organizationMachines = machines.filter(
    (machine) =>
      String(machine.organizationId) === String(organization.organizationId) ||
      String(machine.organizationId) === String(organization.id)
  );

  return (
    <OrganizationSection
      title="Virtual Machines"
      description={`${organizationMachines.length} machines in this organization`}
      icon={Server}

      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            <RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />
            Refresh
          </Button>

          <Button variant="outline" size="sm" asChild>
            <Link
              to={`/instabox/machines?organizationId=${encodeURIComponent(
                organization.organizationId
              )}`}
            >
              View All
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </>
      }

      contentClassName="p-0"
    >
      {isLoading ? (
        <div className="space-y-3 p-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      ) : isError ? (
        <div
          className="flex min-h-48 flex-col items-center justify-center gap-3"
        >
          <AlertCircle className="text-destructive size-7" />

          <p className="text-muted-foreground text-sm">
            Failed to load machines.
          </p>

          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      ) : organizationMachines.length === 0 ? (
        <div
          className="flex min-h-48 flex-col items-center justify-center gap-3"
        >
          <Server className="text-muted-foreground size-9" />

          <p className="text-muted-foreground text-sm">
            No machines found in this organization.
          </p>
        </div>
      ) : (
        <div className="divide-border divide-y">
          {organizationMachines.map((machine) => (
            <Link
              key={machine.machineId}
              to={`/instabox/machines/${encodeURIComponent(machine.machineId)}`}
              className="hover:bg-muted/50 flex items-center gap-2 px-3 py-1.5
                transition-colors"
            >
              <div
                className="bg-primary/10 text-primary flex size-9 shrink-0
                  items-center justify-center rounded-md"
              >
                <Server className="size-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium" title={machine.name || machine.machineId}>
                  {machine.name || 'Unnamed Machine'}
                </div>

                <div
                  className="text-muted-foreground truncate font-mono text-[10px]" title={machine.machineId}
                >
                  {machine.machineId}
                </div>
              </div>

              <MachineStatusBadge state={machine.state} />

              <ArrowRight className="text-muted-foreground size-4 shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </OrganizationSection>
  );
}
