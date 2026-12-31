import type { MachinePort } from '../../ports/types/port.types';

/** Build the VM index once for all rows. Never mutate the shared RTK Query cache. */
export function indexMachinePorts(ports: readonly MachinePort[] | undefined): Map<string, MachinePort[]> {
  const index = new Map<string, MachinePort[]>();

  for (const port of ports ?? []) {
    if (!port || typeof port.machineId !== 'string' || !port.machineId) continue;
    const existing = index.get(port.machineId);
    if (existing) existing.push(port);
    else index.set(port.machineId, [port]);
  }

  for (const group of index.values()) {
    group.sort((a, b) => {
      const first = a.portNumber ?? Number.MAX_SAFE_INTEGER;
      const second = b.portNumber ?? Number.MAX_SAFE_INTEGER;
      return first - second || (a.portName ?? '').localeCompare(b.portName ?? '');
    });
  }

  return index;
}

/** An unloaded or failed first request must not look like a verified zero. */
export function machinePortCount(
  index: ReadonlyMap<string, readonly MachinePort[]>,
  hasData: boolean,
  machineId: string,
): number | undefined {
  return hasData ? (index.get(machineId)?.length ?? 0) : undefined;
}
