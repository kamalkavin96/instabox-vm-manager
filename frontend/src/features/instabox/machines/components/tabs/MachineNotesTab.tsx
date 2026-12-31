import { StickyNote } from 'lucide-react';
import type { Machine } from '../../types/machine.types';
import { useMachineNotes } from '../../hooks/useMachineNotes';
import MachineNotesEditor from '../MachineNotesEditor';

export default function MachineNotesTab({ machine, active }: Readonly<{
  machine: Machine;
  active: boolean;
}>) {
  const model = useMachineNotes(machine.machineId, active);
  return (
    <section className="w-full min-w-0 space-y-4 rounded-lg border bg-card p-4">
      <div className="flex min-w-0 items-center gap-2 border-b pb-3">
        <StickyNote className="size-5 shrink-0 text-amber-500" />
        <h2 className="text-sm font-semibold">Notes</h2>
      </div>
      <MachineNotesEditor model={model} />
    </section>
  );
}
