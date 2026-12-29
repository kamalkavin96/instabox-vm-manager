import type { MachinePort } from '../types/port.types';
import type { PortCleanupRow } from '../types/portCleanup.types';

export function createCleanupRows(ports: readonly MachinePort[]): PortCleanupRow[] {
  const unique = new Map<string, PortCleanupRow>();
  for (const [index, port] of ports.entries()) {
    const key = port.machineId && port.portId
      ? JSON.stringify([port.machineId, port.portId]) : 'invalid:' + index;
    if (!unique.has(key)) unique.set(key, {key, port, scan: null, removal: null});
  }
  return [...unique.values()];
}
export function selectable(row: PortCleanupRow): boolean {
  return row.scan?.outcome === 'CANDIDATE' && row.scan.status === 502 && Boolean(row.scan.reviewToken)
    && Boolean(row.port.portId) && Boolean(row.port.machineId);
}
export function preselect(rows: readonly PortCleanupRow[]): Set<string> {
  return new Set(rows.filter(selectable).map(row => row.key));
}
export function selectedRows(rows: readonly PortCleanupRow[], selected: ReadonlySet<string>) {
  return rows.filter(row => selected.has(row.key) && selectable(row) && row.removal === null);
}
export function groupByMachine(rows: readonly PortCleanupRow[]) {
  const groups = new Map<string, PortCleanupRow[]>();
  for (const row of rows) {
    const group = groups.get(row.port.machineId) ?? [];
    group.push(row);
    groups.set(row.port.machineId, group);
  }
  return [...groups.values()];
}

/** Bounded concurrency, no automatic retries. A cancellation stops dispatching new items. */
export async function runCleanupPool<T>(items: readonly T[], concurrency: number, active: () => boolean,
  task: (item: T) => Promise<void>) {
  let cursor = 0;
  const count = Math.min(items.length, Math.max(1, Math.floor(concurrency)));
  await Promise.all(Array.from({length: count}, async () => {
    while (active() && cursor < items.length) {
      const item = items[cursor++];
      await task(item);
    }
  }));
}
