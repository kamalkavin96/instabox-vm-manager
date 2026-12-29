import { Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

import { useDeleteMachinePortMutation } from '../services/portApi';
import type { MachinePort } from '../types/port.types';
import { getPortError } from '../utils/port.utils';
import { MachineParentLink } from '../../components/ParentReference';


interface Props {
  port: MachinePort;
  onClose: () => void;
}

export default function DeletePortDialog({ port, onClose }: Readonly<Props>) {
  const [deletePort, { isLoading, error }] = useDeleteMachinePortMutation();

  async function confirmDelete() {
    if (isLoading || !port.portId || !port.machineId) return;
    try {
      await deletePort({ machineId: port.machineId, portId: port.portId }).unwrap();
      toast.success(`Port ${port.portNumber} removed.`);
      onClose();
    } catch (failure) {
      toast.error(getPortError(failure, 'Failed to delete port.'));
    }
  }

  return (
    <AlertDialog open onOpenChange={(open) => { if (!open && !isLoading) onClose(); }}>
      <AlertDialogContent
        className="sm:max-w-md"
        onEscapeKeyDown={(event) => { if (isLoading) event.preventDefault(); }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Trash2 className="size-5 text-destructive" /> Delete Port
          </AlertDialogTitle>
          <AlertDialogDescription>
            Remove the published URL from Instabox and close its active connections.
            This does not stop the application running inside the VM.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2 rounded-md border bg-muted/30 p-3 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">Port</span>
            <span className="font-semibold">{port.portNumber} · {port.portName || 'Unnamed'}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">Machine</span>
            <MachineParentLink name={port.machineName} id={port.machineId} disabled={isLoading}
              beforeNavigate={() => { onClose(); return true; }} />
          </div>
        </div>
        {error && (
          <div role="alert" className="border-destructive/20 bg-destructive/5 text-destructive rounded-md border p-3 text-xs">
            {getPortError(error, 'Failed to delete port.')}
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          <Button type="button" variant="destructive" disabled={isLoading || !port.portId || !port.machineId}
            onClick={() => void confirmDelete()}>
            {isLoading ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            {isLoading ? 'Deleting...' : 'Delete Port'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
