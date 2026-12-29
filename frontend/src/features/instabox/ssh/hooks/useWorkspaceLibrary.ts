import { useContext, useEffect, useSyncExternalStore } from 'react';
import { WorkspaceLibraryContext } from '../state/WorkspaceLibraryContext';

export function useWorkspaceLibrary() {
  const store = useContext(WorkspaceLibraryContext);
  if (!store) throw new Error('WorkspaceLibraryProvider is required');
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useEffect(() => {
    void store.ensureLoaded();
    // No abort on terminal/dialog unmount: the authenticated provider owns
    // the request, so reopening or switching VMs reuses its result.
  }, [store]);

  return { ...snapshot, reload: store.reload, save: store.save, remove: store.remove };
}
