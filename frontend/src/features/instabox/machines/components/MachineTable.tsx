import type { ReactNode } from 'react';
import { useState } from 'react';

import {
  Server,
  Activity,
  Layers,
  Cpu,
  MemoryStick,
  HardDrive,
  Building2,
  CreditCard,
  ShieldCheck,
  ShieldOff,
  Clock3,
  CircleCheck,
  Circle,
  CircleHelp,
  MoreHorizontal,
  ArrowUpRight,
  Network as PortsIcon,
} from 'lucide-react';

import type { LucideIcon } from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import type { Machine } from '../types/machine.types';

import {
  formatMemory,
  formatDisk,
  formatDateTime,
} from '../utils/machine.utils';

import MachineNameCell from './MachineNameCell';
import MachineNotesDialog from './MachineNotesDialog';
import { useGetInstaboxMachineNotesSummaryQuery } from '../services/machineNotesApi';
import CompactText from '../../components/CompactText';
import { OrganizationParentLink } from '../../components/ParentReference';
import { machineDetailPath } from '../../utils/parentNavigation';

import MachineStatusBadge from './MachineStatusBadge';
import MachinePortPreview, { MachinePortCountButton } from './MachinePortPreview';
import type { MachinePortInventory } from '../hooks/useMachinePortInventory';

// ======================================================
// Table Column Configuration
// ======================================================

interface ColumnDefinition {
  key: string;
  label: string;
  icon: LucideIcon;
  className?: string;
}

const COLUMNS: ColumnDefinition[] = [
  {
    key: 'machine',
    label: 'Machine',
    icon: Server,
    className: 'min-w-44',
  },
  {
    key: 'state',
    label: 'State',
    icon: Activity,
  },
  {
    key: 'ports',
    label: 'Ports',
    icon: PortsIcon,
    className: 'w-16',
  },
  {
    key: 'template',
    label: 'Template',
    icon: Layers,
  },
  {
    key: 'cpu',
    label: 'CPU',
    icon: Cpu,
  },
  {
    key: 'memory',
    label: 'Memory',
    icon: MemoryStick,
  },
  {
    key: 'disk',
    label: 'Disk (R/P)',
    icon: HardDrive,
  },
  {
    key: 'runtime',
    label: 'Runtime',
    icon: Activity,
  },
  {
    key: 'organization',
    label: 'Organization',
    icon: Building2,
    className: 'min-w-44',
  },
  {
    key: 'plan',
    label: 'Plan',
    icon: CreditCard,
  },
  {
    key: 'vault',
    label: 'Vault',
    icon: ShieldCheck,
  },
  {
    key: 'syncedAt',
    label: 'Last Synced',
    icon: Clock3,
  },
];

const COLUMN_COUNT = COLUMNS.length + 2;

const EMPTY_MACHINES: Machine[] = [];

// ======================================================
// Reusable Table Value
// ======================================================

interface TableValueProps {
  icon?: LucideIcon;
  children: ReactNode;
  iconClassName?: string;
  className?: string;
}

function TableValue({
  icon: Icon,
  children,
  iconClassName,
  className,
}: Readonly<TableValueProps>) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5',
        'text-xs whitespace-nowrap',
        'text-foreground',
        className
      )}
    >
      {Icon && (
        <Icon
          className={cn(
            'size-3.5 shrink-0',
            'text-muted-foreground',
            iconClassName
          )}
        />
      )}

      {typeof children === 'string' || typeof children === 'number' ? <CompactText value={children} /> : children}
    </div>
  );
}

// ======================================================
// Machine Table
// ======================================================

interface MachineTableProps {
  machines: Machine[];
  portInventory: MachinePortInventory;
  loading?: boolean;
  selectedIds: ReadonlySet<string>;
  onSelect: (ids: string[], checked: boolean) => void;
}

export default function MachineTable({
  machines = EMPTY_MACHINES,
  portInventory,
  loading = false,
  selectedIds,
  onSelect,
}: Readonly<MachineTableProps>) {
  const navigate = useNavigate();
  const [notesMachine, setNotesMachine] = useState<Machine | null>(null);
  const { currentData: noteIds, isError: summaryError } = useGetInstaboxMachineNotesSummaryQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const machinesWithNotes = new Set(noteIds ?? []);

  const [portsSelection, setPortsSelection] = useState<{ machine: Machine; trigger: HTMLButtonElement } | null>(null);
  const machineList = Array.isArray(machines) ? machines : EMPTY_MACHINES;

  const visibleIds = machineList.map(machine => machine.machineId);
  const checkedCount = visibleIds.filter(id => selectedIds.has(id)).length;
  const allChecked = visibleIds.length > 0 && checkedCount === visibleIds.length;

  const openMachine = (id: string) => {
    const path = machineDetailPath(id);
    if (path) navigate(path);
  };

  return (
    <div
      className="border-border bg-card min-w-0 overflow-hidden rounded-md
        border"
    >
      {portsSelection && (
        <MachinePortPreview key={portsSelection.machine.machineId} machine={portsSelection.machine}
          inventory={portInventory} trigger={portsSelection.trigger} close={() => setPortsSelection(null)} />
      )}
      <Table>
        {/* Table Header */}
        <TableHeader className="bg-muted/50">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-10 pl-3">
              <Checkbox
                aria-label="Select all visible machines"
                disabled={loading || !visibleIds.length}
                checked={allChecked ? true : checkedCount > 0 ? 'indeterminate' : false}
                onCheckedChange={checked => onSelect(visibleIds, checked === true)}
              />
            </TableHead>
            {COLUMNS.map((column) => {
              const Icon = column.icon;

              return (
                <TableHead
                  key={column.key}
                  className={cn(
                    'h-8 px-2 whitespace-nowrap',
                    'text-xs font-semibold',
                    column.className
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="text-muted-foreground size-4 shrink-0" />

                    {column.label}
                  </div>
                </TableHead>
              );
            })}

            <TableHead className="w-12">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {/* Loading State */}
          {loading &&
            Array.from({ length: 6 }, (_, rowIndex) => (
              <TableRow key={`loading-${rowIndex}`}>
                {Array.from({ length: COLUMN_COUNT }, (_, columnIndex) => (
                  <TableCell key={columnIndex} className="py-3">
                    <Skeleton className="h-7 w-full min-w-12" />
                  </TableCell>
                ))}
              </TableRow>
            ))}

          {/* Empty State */}
          {!loading && machineList.length === 0 && (
            <TableRow>
              <TableCell colSpan={COLUMN_COUNT}>
                <div
                  className="flex min-h-64 flex-col items-center justify-center
                    gap-3"
                >
                  <div
                    className="bg-muted text-muted-foreground flex size-12
                      items-center justify-center rounded-md"
                  >
                    <Server className="size-6" />
                  </div>

                  <h3 className="font-semibold">No machines found</h3>

                  <p className="text-muted-foreground text-sm">
                    No machines match the current view.
                  </p>
                </div>
              </TableCell>
            </TableRow>
          )}

          {/* Machine Rows */}
          {!loading &&
            machineList.map((machine) => (
              <TableRow
                key={machine.machineId}
                data-state={selectedIds.has(machine.machineId) ? 'selected' : undefined}
                onClick={() => openMachine(machine.machineId)}
                className="hover:bg-muted/50 cursor-pointer transition-colors"
              >
                <TableCell className="w-10 pl-3" onClick={event => event.stopPropagation()}>
                  <Checkbox
                    aria-label={`Select ${machine.name || machine.machineId}`}
                    checked={selectedIds.has(machine.machineId)}
                    onCheckedChange={checked => onSelect([machine.machineId], checked === true)}
                  />
                </TableCell>
                {/* 1. Machine */}
                {/* Coloured icon, neutral name and ID */}

                <TableCell className="py-1.5">
                  <MachineNameCell machine={machine}
                    hasNotes={summaryError || !noteIds ? undefined : machinesWithNotes.has(machine.machineId)}
                    onOpenNotes={() => setNotesMachine(machine)} />
                </TableCell>

                {/* 2. State */}
                {/* Dynamic semantic colours */}

                <TableCell>
                  <div className="space-y-1">
                    <MachineStatusBadge state={machine.state} />

                    {machine.desiredState &&
                      machine.desiredState.toLowerCase() !==
                        machine.state?.toLowerCase() && (
                        <CompactText value={`Desired: ${machine.desiredState}`} className="max-w-28 text-muted-foreground text-[11px]" />
                      )}
                  </div>
                </TableCell>

                {/* Published ports: independent action, never navigate the VM row. */}
                <TableCell onClick={(event) => event.stopPropagation()}>
                  <MachinePortCountButton machine={machine} inventory={portInventory}
                    open={(trigger) => setPortsSelection({ machine, trigger })} />
                </TableCell>

                {/* 3. Template */}
                {/* Neutral */}

                <TableCell>
                  <div className="flex items-center gap-2">
                    <Layers className="text-muted-foreground size-4 shrink-0" />

                    <div className="min-w-0">
                      <CompactText value={machine.templateId} className="max-w-32 font-medium" />

                      {machine.templateVersion && (
                        <CompactText value={machine.templateVersion} className="max-w-32 text-muted-foreground text-[11px]" />
                      )}
                    </div>
                  </div>
                </TableCell>

                {/* 4. CPU */}
                {/* Neutral */}

                <TableCell>
                  <TableValue icon={Cpu}>
                    {machine.vcpus != null ? `${machine.vcpus} vCPU` : '-'}
                  </TableValue>
                </TableCell>

                {/* 5. Memory */}
                {/* Neutral */}

                <TableCell>
                  <TableValue icon={MemoryStick}>
                    {formatMemory(machine.memMiB)}
                  </TableValue>
                </TableCell>

                {/* 6. Disk */}
                {/* Neutral */}

                <TableCell>
                  <TableValue icon={HardDrive}>
                    {formatDisk(machine.rootDiskGiB, machine.persistentDiskGiB)}
                  </TableValue>
                </TableCell>

                {/* 7. Runtime */}
                {/* Semantic colour */}

                <TableCell>
                  {machine.runtimeReady === true ? (
                    <TableValue
                      icon={CircleCheck}
                      iconClassName="
                                            text-emerald-600
                                            dark:text-emerald-400
                                        "
                      className="font-medium text-emerald-700
                        dark:text-emerald-400"
                    >
                      Ready
                    </TableValue>
                  ) : machine.runtimeReady === false ? (
                    <TableValue icon={Circle} className="text-muted-foreground">
                      Not Ready
                    </TableValue>
                  ) : (
                    <TableValue
                      icon={CircleHelp}
                      className="text-muted-foreground"
                    >
                      Unknown
                    </TableValue>
                  )}
                </TableCell>

                {/* 8. Organization */}
                {/* Neutral */}

                <TableCell>
                  <OrganizationParentLink organizationId={machine.organizationId} />
                </TableCell>

                {/* 9. Plan */}
                {/* Neutral */}

                <TableCell>
                  <span
                    className="border-border bg-muted/50 text-foreground
                      inline-flex items-center rounded-sm border px-2 py-0.5
                      text-[11px] font-medium"
                  >
                    {machine.free === true
                      ? 'FREE'
                      : machine.free === false
                        ? 'NON-FREE'
                        : 'UNKNOWN'}
                  </span>
                </TableCell>

                {/* 10. Vault */}
                {/* Semantic colour */}

                <TableCell>
                  {machine.vault === true ? (
                    <TableValue
                      icon={ShieldCheck}
                      iconClassName="
                                            text-emerald-600
                                            dark:text-emerald-400
                                        "
                      className="font-medium text-emerald-700
                        dark:text-emerald-400"
                    >
                      Enabled
                    </TableValue>
                  ) : machine.vault === false ? (
                    <TableValue
                      icon={ShieldOff}
                      className="text-muted-foreground"
                    >
                      Disabled
                    </TableValue>
                  ) : (
                    <TableValue
                      icon={CircleHelp}
                      className="text-muted-foreground"
                    >
                      Unknown
                    </TableValue>
                  )}
                </TableCell>

                {/* 11. Last Synced */}
                {/* Neutral */}

                <TableCell>
                  <TableValue icon={Clock3} className="text-muted-foreground">
                    {formatDateTime(machine.syncedAt)}
                  </TableValue>
                </TableCell>

                {/* 12. Actions */}

                <TableCell
                  className="text-right"
                  onClick={(event) => event.stopPropagation()}
                >
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-foreground
                          size-8"
                        aria-label={`Actions for ${machine.name || machine.machineId}`}
                      >
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => openMachine(machine.machineId)}
                      >
                        <ArrowUpRight className="text-muted-foreground size-4" />
                        Manage Machine
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
      {notesMachine && (
        <MachineNotesDialog key={notesMachine.machineId} machine={notesMachine}
          onClose={() => setNotesMachine(null)} />
      )}
    </div>
  );
}
