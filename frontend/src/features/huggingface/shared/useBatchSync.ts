import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';

type Progress = { completed: number; total: number };
const activeBatches = new Map<string, Progress>();
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function publish(label: string, progress: Progress | null) {
  if (progress) activeBatches.set(label, progress); else activeBatches.delete(label);
  for (const listener of listeners) listener();
}
/**
 * One running batch per resource kind, even when switching between an account
 * workspace and the global list. Rows stay cached while the batch is executing.
 */
export function useBatchSync(label: string, sync: (accountId: string) => Promise<unknown>, refresh: (accountIds: string[]) => void) {
  const progress = useSyncExternalStore(subscribe, () => activeBatches.get(label) ?? null, () => null);
  async function run(accountIds: string[]) {
    if (activeBatches.has(label) || !accountIds.length) return;
    const ids = [...new Set(accountIds)];
    publish(label, { completed: 0, total: ids.length });
    let failed = 0;
    try {
      for (let index = 0; index < ids.length; index++) {
        try { await sync(ids[index]); } catch { failed++; }
        publish(label, { completed: index + 1, total: ids.length });
      }
      // Even failed syncs can partially change remote state; refresh once.
      refresh(ids);
      if (failed) toast.error(`${label}: ${ids.length - failed}/${ids.length} accounts synchronized; ${failed} failed.`);
      else toast.success(`${label}: ${ids.length} accounts synchronized.`);
    } finally {
      publish(label, null);
    }
  }
  return { progress, run };
}
