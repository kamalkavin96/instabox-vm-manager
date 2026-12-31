import { AlertCircle, ExternalLink, Globe, Loader2, Network, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { getSafePortUrl } from '../../ports/utils/port.utils';
import type { MachinePort } from '../../ports/types/port.types';
import type { Machine } from '../types/machine.types';
import type { MachinePortInventory } from '../hooks/useMachinePortInventory';
import { machinePortCount } from '../utils/machinePortInventory';

interface CountProps {
  machine: Machine;
  inventory: MachinePortInventory;
  open: (trigger: HTMLButtonElement) => void;
}

export function MachinePortCountButton({ machine, inventory, open }: Readonly<CountProps>) {
  const count = machinePortCount(inventory.byMachine, inventory.hasData, machine.machineId);
  const loading = count === undefined && !inventory.isError;
  const name = machine.name || machine.machineId;
  const description = count === undefined
    ? (inventory.isError ? 'Unable to load ports' : 'Loading ports')
    : `${count} published ${count === 1 ? 'port' : 'ports'}${inventory.isError ? ' (last loaded)' : ''}`;

  return (
    <Button type="button" size="xs" variant="outline"
      aria-haspopup="dialog" aria-label={`View ports for ${name}: ${description}`}
      title={description}
      className={cn('min-w-12 gap-1 tabular-nums', inventory.isError
        ? 'text-amber-600 dark:text-amber-400'
        : count ? 'text-violet-600 dark:text-violet-400' : 'text-muted-foreground')}
      onClick={(event) => { event.stopPropagation(); open(event.currentTarget); }}>
      {loading ? <Loader2 className="size-3.5 animate-spin" />
        : inventory.isError ? <AlertCircle className="size-3.5" />
          : <Network className="size-3.5" />}
      {count ?? '—'}
    </Button>
  );
}

const EMPTY_PORTS: MachinePort[] = [];

interface PreviewProps {
  machine: Machine;
  inventory: MachinePortInventory;
  close: () => void;
  trigger: HTMLButtonElement;
}

export default function MachinePortPreview({ machine, inventory, close, trigger }: Readonly<PreviewProps>) {
  const ports = inventory.byMachine.get(machine.machineId) ?? EMPTY_PORTS;
  const count = machinePortCount(inventory.byMachine, inventory.hasData, machine.machineId);
  const name = machine.name || machine.machineId;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-3xl"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (trigger.isConnected) trigger.focus();
        }}>
        <DialogHeader className="min-w-0 pr-8">
          <DialogTitle className="flex min-w-0 items-center gap-2">
            <Network className="size-5 shrink-0 text-violet-600 dark:text-violet-400" />
            <span className="min-w-0 break-all">Ports — {name}</span>
          </DialogTitle>
          <DialogDescription className="break-all">
            {count === undefined ? 'Published ports' : `${count} published ${count === 1 ? 'port' : 'ports'}`}
            {' · '}Service health is not checked
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-end">
          <Button type="button" size="sm" variant="outline" disabled={inventory.isFetching}
            onClick={inventory.refresh}>
            <RefreshCw className={cn('size-4 text-blue-600 dark:text-blue-400', inventory.isFetching && 'animate-spin')} />
            Refresh
          </Button>
        </div>

        {inventory.isError && (
          <p role="alert" className="flex items-center gap-2 rounded-md border border-amber-500/30 p-2 text-xs text-amber-700 dark:text-amber-400">
            <AlertCircle className="size-4 shrink-0" />
            {inventory.hasData ? 'Refresh failed. Showing the last loaded port inventory.' : 'Unable to load ports. Click Refresh to retry.'}
          </p>
        )}

        {!inventory.hasData && !inventory.isError ? (
          <p role="status" className="flex min-h-24 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading ports…
          </p>
        ) : inventory.hasData && ports.length === 0 ? (
          <div className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-md border text-sm text-muted-foreground">
            <Network className="size-6 text-violet-500" />
            No published ports for this machine.
          </div>
        ) : ports.length > 0 ? (
          <div className="min-w-0 rounded-md border">
            <Table className="table-fixed">
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-2/5">Name</TableHead>
                  <TableHead className="w-20">Port</TableHead>
                  <TableHead>URL</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ports.map((port, index) => {
                  const safeUrl = getSafePortUrl(port.url);
                  const portName = port.portName || 'Unnamed port';
                  return (
                    <TableRow key={port.portId ?? `${port.portNumber ?? 'unknown'}-${index}`}>
                      <TableCell className="min-w-0">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Globe className="size-3.5 shrink-0 text-violet-500" />
                          <span title={portName} className="min-w-0 truncate text-xs font-medium">{portName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex rounded-sm border bg-muted/40 px-1.5 py-0.5 font-mono text-xs">
                          {port.portNumber ?? '—'}
                        </span>
                      </TableCell>
                      <TableCell className="min-w-0">
                        {safeUrl ? (
                          <a href={safeUrl} target="_blank" rel="noopener noreferrer"
                            aria-label={`Open ${portName} in a new tab`} title={port.url ?? safeUrl}
                            className="flex min-w-0 items-center gap-1.5 text-xs text-primary hover:underline focus-visible:underline">
                            <span className="min-w-0 flex-1 truncate">{port.url}</span>
                            <ExternalLink className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                          </a>
                        ) : (
                          <span title={port.url || 'No HTTP(S) URL available'}
                            className="block min-w-0 truncate text-xs text-muted-foreground">
                            {port.url || '—'}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
