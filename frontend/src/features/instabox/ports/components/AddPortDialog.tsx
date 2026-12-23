import { useState, useMemo } from 'react';
import type { FormEvent } from 'react';
import { Globe, Loader2, Network, Plus, RefreshCw, Server } from 'lucide-react';
import { toast } from 'sonner';

import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

import { useGetMachineByIdQuery, useGetMachinesQuery } from '../../machines/services/machineApi';
import { useAddMachinePortMutation } from '../services/portApi';
import { getPortError } from '../utils/port.utils';

interface Props {
  machineId?: string;
  onClose: () => void;
}

export default function AddPortDialog({ machineId, onClose }: Readonly<Props>) {
  const [selectedId, setSelectedId] = useState(machineId ?? '');
  const [portNumber, setPortNumber] = useState('');
  const [name, setName] = useState('');
  const [validationError, setValidationError] = useState('');
  const [addPort, { isLoading, error }] = useAddMachinePortMutation();

  // Fetch the machine inventory, not the port inventory: machines with zero
  // mapped ports must be available in the global dropdown too.
  const inventory = useGetMachinesQuery(undefined, {
    skip: Boolean(machineId),
    refetchOnMountOrArgChange: true,
  });
  const currentMachine = useGetMachineByIdQuery(machineId ?? '', {
    skip: !machineId,
  });
  const machines = useMemo(() => {
    const rows = Array.isArray(inventory.currentData) ? inventory.currentData : [];
    return Array.from(new Map(rows.filter((row) => row.machineId)
      .map((row) => [row.machineId, row])).values())
      .sort((a, b) => (a.name || a.machineId).localeCompare(b.name || b.machineId));
  }, [inventory.currentData]);
  const validMachine = machineId
    ? selectedId === machineId
    : machines.some((row) => row.machineId === selectedId);

  function closeDialog() {
    if (!isLoading) onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    const number = Number(portNumber);
    const trimmedName = name.trim();
    if (!validMachine) {
      setValidationError('Select a machine.');
      return;
    }
    if (!/^\d+$/.test(portNumber) || !Number.isInteger(number) || number < 1024 || number > 65535) {
      setValidationError('Enter a port number between 1024 and 65535.');
      return;
    }
    if (number === 5901 || number === 6768) {
      setValidationError('This port is reserved by Instabox.');
      return;
    }
    if (!trimmedName) {
      setValidationError('Enter a port name.');
      return;
    }
    setValidationError('');
    try {
      await addPort({ machineId: selectedId, portNumber: number, name: trimmedName }).unwrap();
      toast.success(`Port ${number} published successfully.`);
      onClose();
    } catch (failure) {
      toast.error(getPortError(failure, 'Failed to publish port.'));
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) closeDialog(); }}>
      <DialogContent
        className="sm:max-w-lg"
        showCloseButton={!isLoading}
        onEscapeKeyDown={(event) => { if (isLoading) event.preventDefault(); }}
        onInteractOutside={(event) => { if (isLoading) event.preventDefault(); }}
      >
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-md">
              <Network className="size-5" />
            </div>
            <div>
              <DialogTitle>Add Port</DialogTitle>
              <DialogDescription className="mt-1 text-xs">
                Publish an HTTP service on an Instabox machine.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {(validationError || error) && (
            <div role="alert" className="border-destructive/20 bg-destructive/5 text-destructive rounded-md border p-3 text-xs">
              {validationError || getPortError(error, 'Failed to publish port.')}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="add-port-machine"><Server className="size-3.5" /> Machine</Label>
            <Select value={selectedId} onValueChange={setSelectedId}
              disabled={Boolean(machineId) || isLoading || inventory.isLoading || machines.length === 0}>
              <SelectTrigger id="add-port-machine" className="w-full">
                <SelectValue placeholder={inventory.isLoading ? 'Loading machines...' : 'Select a VM'} />
              </SelectTrigger>
              <SelectContent position="popper" className="max-h-64">
                {machineId ? (
                  <SelectItem value={machineId}>{currentMachine.currentData?.name || machineId}</SelectItem>
                ) : machines.map((machine) => (
                  <SelectItem key={machine.machineId} value={machine.machineId}>
                    {machine.name || machine.machineId}{machine.state ? ` · ${machine.state}` : ''}
                    {machine.name ? ` · …${machine.machineId.slice(-8)}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedId && <p className="text-muted-foreground break-all font-mono text-[10px]">{selectedId}</p>}
            {!machineId && inventory.isError && (
              <div role="alert" className="flex items-center justify-between gap-2 text-xs text-destructive">
                {getPortError(inventory.error, 'Could not load machines.')}
                <Button type="button" variant="outline" size="sm" disabled={inventory.isFetching || isLoading}
                  onClick={() => void inventory.refetch()}><RefreshCw className="size-3.5" /> Retry</Button>
              </div>
            )}
            {!machineId && !inventory.isFetching && !inventory.isError && machines.length === 0 && (
              <p className="text-xs text-muted-foreground">No registered machines. Sync an organization first.</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="add-port-name">Port Name</Label>
            <Input id="add-port-name" placeholder="e.g. Web server" value={name}
              onChange={(event) => setName(event.target.value)} disabled={isLoading} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="add-port-number">Port Number</Label>
            <Input id="add-port-number" type="number" inputMode="numeric" min={1024} max={65535} step={1}
              placeholder="e.g. 8080" value={portNumber} onChange={(event) => setPortNumber(event.target.value)}
              className="font-mono" disabled={isLoading} required />
            <p className="text-xs text-muted-foreground">1024–65535. Ports 5901 and 6768 are reserved.</p>
          </div>

          <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-xs">
            <Globe className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-medium">Public HTTP access</p>
              <p className="mt-1 text-muted-foreground">
                Anyone with the URL can reach this service. Publish only services meant to be exposed.
                This does not start the application on the VM.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isLoading} onClick={closeDialog}>Cancel</Button>
            <Button type="submit" disabled={isLoading || !validMachine}>
              {isLoading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              {isLoading ? 'Publishing...' : 'Add Port'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
