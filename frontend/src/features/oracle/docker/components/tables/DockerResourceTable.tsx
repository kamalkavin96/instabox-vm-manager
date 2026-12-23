import type { ReactNode } from 'react';
import { Container, type LucideIcon } from 'lucide-react';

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
import DockerRowActions from '../DockerRowActions';
import type { DockerResource, DockerResourceType, DockerManagementTarget } from '../../types/docker.types';

export interface DockerTableColumn<T> {
  key: string;
  label: string;
  icon?: LucideIcon;
  className?: string;
  render: (item: T) => ReactNode;
}

interface Props<T extends DockerResource> {
  items: T[];
  columns: DockerTableColumn<T>[];
  loading?: boolean;
  resourceName: DockerResourceType;
  onAction: (target: DockerManagementTarget) => void;
  hasActiveFilters?: boolean;
  getRowKey: (item: T, index: number) => string;
}

export default function DockerResourceTable<T extends DockerResource>({
  items,
  columns,
  loading = false,
  resourceName,
  hasActiveFilters = false,
  getRowKey,
  onAction,
}: Readonly<Props<T>>) {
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

              return (
                <TableHead
                  key={column.key}
                  className={cn(
                    'h-8 px-2 text-xs font-semibold whitespace-nowrap',
                    column.className
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    {Icon && (
                      <Icon className="text-muted-foreground size-3.5" />
                    )}

                    {column.label}
                  </div>
                </TableHead>
              );
            })}
            <TableHead className={cn("h-8 px-2 text-right text-xs font-semibold whitespace-nowrap", resourceName === "containers" ? "min-w-60" : "min-w-44")}>Actions</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {loading &&
            Array.from({ length: 7 }, (_, index) => (
              <TableRow key={index}>
                {columns.map((column) => (
                  <TableCell key={column.key}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                ))}
                <TableCell><Skeleton className="ml-auto h-6 w-28" /></TableCell>
              </TableRow>
            ))}

          {!loading &&
            items.map((item, index) => (
              <TableRow
                key={getRowKey(item, index)}
                className="hover:bg-muted/40"
              >
                {columns.map((column) => (
                  <TableCell key={column.key} className="px-2 py-1">
                    {column.render(item)}
                  </TableCell>
                ))}
                <TableCell className="px-2 py-1">
                  <DockerRowActions kind={resourceName} resource={item} onAction={onAction} />
                </TableCell>
              </TableRow>
            ))}

          {!loading && items.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length + 1}>
                <div
                  className="flex min-h-32 flex-col items-center justify-center
                    gap-2"
                >
                  <div
                    className="bg-muted flex size-12 items-center justify-center
                      rounded-lg"
                  >
                    <Container className="text-muted-foreground size-6" />
                  </div>

                  <h3 className="text-sm font-semibold">
                    No {resourceName} found
                  </h3>

                  <p className="text-muted-foreground text-xs">
                    {hasActiveFilters
                      ? 'No resources match the selected filters.'
                      : 'No Docker resources are available. Try synchronizing Docker.'}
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
