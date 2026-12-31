import { Server } from 'lucide-react';
import CompactIdentityCell from '../../components/CompactIdentityCell';
import { machineDetailPath } from '../../utils/parentNavigation';

import type { Machine } from '../types/machine.types';
import MachineNotesIcon from './MachineNotesIcon';

const MACHINE_ACCENTS = [
  // Blue
  `
        bg-blue-50 text-blue-600 border-blue-200
        dark:bg-blue-950/50 dark:text-blue-400
        dark:border-blue-900
    `,

  // Emerald
  `
        bg-emerald-50 text-emerald-600 border-emerald-200
        dark:bg-emerald-950/50 dark:text-emerald-400
        dark:border-emerald-900
    `,

  // Violet
  `
        bg-violet-50 text-violet-600 border-violet-200
        dark:bg-violet-950/50 dark:text-violet-400
        dark:border-violet-900
    `,

  // Cyan
  `
        bg-cyan-50 text-cyan-600 border-cyan-200
        dark:bg-cyan-950/50 dark:text-cyan-400
        dark:border-cyan-900
    `,

  // Orange
  `
        bg-orange-50 text-orange-600 border-orange-200
        dark:bg-orange-950/50 dark:text-orange-400
        dark:border-orange-900
    `,

  // Pink
  `
        bg-pink-50 text-pink-600 border-pink-200
        dark:bg-pink-950/50 dark:text-pink-400
        dark:border-pink-900
    `,
];

interface MachineNameCellProps {
  machine: Machine;
  hasNotes: boolean | undefined;
  onOpenNotes: () => void;
}

export default function MachineNameCell({
  machine,
  hasNotes,
  onOpenNotes,
}: Readonly<MachineNameCellProps>) {
  const accent =
    MACHINE_ACCENTS[Math.abs(machine.id) % MACHINE_ACCENTS.length] ??
    MACHINE_ACCENTS[0];

  return <CompactIdentityCell name={machine.name} id={machine.machineId}
    fallbackName="Unnamed Machine" label="Machine" icon={Server}
    accent={accent} to={machineDetailPath(machine.machineId)}
    nameAction={<MachineNotesIcon machineName={machine.name || machine.machineId}
            hasNotes={hasNotes} onOpen={onOpenNotes} />} />;
}
