import { StickyNote } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Machine } from '../types/machine.types';
import { useMachineNotes } from '../hooks/useMachineNotes';
import MachineNotesEditor from './MachineNotesEditor';

export default function MachineNotesDialog({ machine, onClose }: Readonly<{
  machine: Machine;
  onClose: () => void;
}>) {
  const model = useMachineNotes(machine.machineId);
  function close() {
    if (model.busy) return;
    if (model.dirty && !window.confirm('Close without saving your changes?')) return;
    onClose();
  }
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent showCloseButton={!model.busy}
        className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-8">
            <StickyNote className="size-5 shrink-0 text-amber-500" />
            <span className="min-w-0 break-all">Notes — {machine.name || 'Unnamed Machine'}</span>
          </DialogTitle>
          <DialogDescription className="break-all">VM ID: {machine.machineId}</DialogDescription>
        </DialogHeader>
        <MachineNotesEditor model={model} compact />
      </DialogContent>
    </Dialog>
  );
}
