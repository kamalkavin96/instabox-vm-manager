import {
  Network,
  Hash,
  Server,
  Globe,
  Cable,
  ShieldCheck,
  Clock3,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from 'lucide-react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import PortTableRow from './PortTableRow';

import type { MachinePort, PortSort, PortSortField } from '../types/port.types';

const COLUMNS = [
  {
    field: 'portName',
    label: 'Port & ID',
    icon: Network,
    width: 'min-w-44',
  },
  {
    field: 'portNumber',
    label: 'Port',
    icon: Hash,
    width: 'min-w-16',
  },
  {
    field: 'machineName',
    label: 'Machine & ID',
    icon: Server,
    width: 'min-w-44',
  },
  {
    field: 'url',
    label: 'URL',
    icon: Globe,
    width: 'min-w-40',
  },
  {
    field: 'protocol',
    label: 'Protocol',
    icon: Cable,
    width: 'min-w-20',
  },
  {
    field: 'access',
    label: 'Access',
    icon: ShieldCheck,
    width: 'min-w-20',
  },
  {
    field: 'createdAt',
    label: 'Created At',
    icon: Clock3,
    width: 'min-w-32',
  },
] as const;

interface Props {
  ports: MachinePort[];
  loading?: boolean;
  sort: PortSort;
  hasActiveFilters?: boolean;
  hideMachineColumn?: boolean;
  onSort: (field: PortSortField) => void;
  onRename: (port: MachinePort) => void;
  onDelete: (port: MachinePort) => void;
}

export default function PortTable({
  ports,
  loading = false,
  sort,
  hasActiveFilters = false,
  hideMachineColumn = false,
  onSort,
  onRename,
  onDelete,
}: Readonly<Props>) {
  const columns = COLUMNS.filter(
    (column) => !hideMachineColumn || column.field !== 'machineName'
  );

  const columnCount = columns.length + 1;

  return (
    <div
      className="border-border bg-card min-h-0 min-w-0 flex-1 overflow-auto
        rounded-md border"
    >
      <Table className="text-xs">
        <TableHeader className="bg-muted sticky top-0 z-10">
          <TableRow className="hover:bg-muted">
            {columns.map((column) => {
              const Icon = column.icon;

              const active = sort.field === column.field;

              const SortIcon = active
                ? sort.direction === 'asc'
                  ? ArrowUp
                  : ArrowDown
                : ArrowUpDown;

              return (
                <TableHead
                  key={column.field}
                  aria-sort={
                    active
                      ? sort.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                  className={cn('h-8 px-2 text-xs whitespace-nowrap', column.width)}
                >
                  <button
                    type="button"
                    onClick={() => onSort(column.field)}
                    className="flex items-center gap-1.5 font-semibold"
                  >
                    <Icon className="text-muted-foreground size-3.5" />

                    {column.label}

                    <SortIcon
                      className={cn(
                        'size-3',
                        active ? 'text-primary' : 'text-muted-foreground/50'
                      )}
                    />
                  </button>
                </TableHead>
              );
            })}

            <TableHead className="h-8 min-w-36 whitespace-nowrap text-right text-xs font-semibold">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading &&
            Array.from({ length: 7 }, (_, index) => (
              <TableRow key={index}>
                {Array.from({ length: columnCount }, (_, cell) => (
                  <TableCell key={cell}>
                    <Skeleton className="h-8 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))}

          {!loading &&
            ports.map((port) => (
              <PortTableRow
                key={JSON.stringify([
                  port.machineId,
                  port.portId,
                  port.portNumber,
                ])}
                port={port}
                hideMachineColumn={hideMachineColumn}
                onRename={onRename}
                onDelete={onDelete}
              />
            ))}

          {!loading && ports.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columnCount}>
                <div
                  className="flex min-h-56 flex-col items-center justify-center
                    gap-2"
                >
                  <div
                    className="bg-muted flex size-12 items-center justify-center
                      rounded-lg"
                  >
                    <Network className="text-muted-foreground size-6" />
                  </div>

                  <h3 className="text-sm font-semibold">No ports found</h3>

                  <p className="text-muted-foreground text-xs">
                    {hasActiveFilters
                      ? 'No ports match the selected filters.'
                      : 'No port mappings are available.'}
                  </p>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
