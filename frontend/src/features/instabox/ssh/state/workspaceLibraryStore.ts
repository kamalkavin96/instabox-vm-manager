import type { LibraryDraft, LibraryItem } from '../types/library.types';

interface LibraryApi {
  load(signal?: AbortSignal): Promise<LibraryItem[]>;
  save(draft: LibraryDraft, id?: string): Promise<LibraryItem>;
  remove(id: string, revision: number): Promise<void>;
}

export interface WorkspaceLibrarySnapshot {
  items: LibraryItem[];
  loading: boolean;
  error: string;
  busy: boolean;
}

/**
 * One cache per authenticated application session. It is deliberately not
 * persisted to localStorage and is never keyed by the VM or dialog.
 */
export function createWorkspaceLibraryStore(
  api: LibraryApi,
  describeError: (error: unknown) => string,
  enabled = true,
) {
  let snapshot: WorkspaceLibrarySnapshot = {
    items: [], loading: enabled, error: enabled ? '' : 'Sign in to access your saved library.', busy: false,
  };
  let loaded = false;
  let inFlight: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  function publish(patch: Partial<WorkspaceLibrarySnapshot>) {
    snapshot = { ...snapshot, ...patch };
    for (const listener of [...listeners]) listener();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  function getSnapshot() {
    return snapshot;
  }

  function reload(): Promise<void> {
    if (!enabled || snapshot.busy) return Promise.resolve();
    if (inFlight) return inFlight;

    // Set the promise before publishing, so simultaneous consumers, including
    // React StrictMode's repeated mount effects, share exactly one fetch.
    const request = Promise.resolve().then(async () => {
      try {
        const items = await api.load();
        loaded = true;
        publish({ items, loading: false, error: '' });
      } catch (error) {
        loaded = false;
        // Do not offer an out-of-date command after a failed explicit refresh.
        publish({ items: [], loading: false, error: describeError(error) });
      } finally {
        inFlight = null;
      }
    });
    inFlight = request;
    publish({ loading: true, error: '' });
    return request;
  }

  function ensureLoaded(): Promise<void> {
    if (inFlight) return inFlight;
    return loaded ? Promise.resolve() : reload();
  }

  function beginMutation() {
    if (!enabled || !loaded || snapshot.loading || snapshot.busy || snapshot.error) {
      throw new Error('Library is unavailable or busy. Please try again.');
    }
    // Synchronous shared lock: two different terminal/dialog instances cannot
    // mutate the library simultaneously.
    publish({ busy: true });
  }

  async function save(draft: LibraryDraft, id?: string): Promise<LibraryItem> {
    beginMutation();
    try {
      const saved = await api.save(draft, id);
      // Keep server-assigned revision, version and timestamps, not the draft.
      publish({ items: [...snapshot.items.filter(item => item.id !== saved.id), saved] });
      return saved;
    } finally {
      publish({ busy: false });
    }
  }

  async function remove(item: LibraryItem): Promise<void> {
    beginMutation();
    try {
      await api.remove(item.id, item.revision);
      publish({ items: snapshot.items.filter(current => current.id !== item.id) });
    } finally {
      publish({ busy: false });
    }
  }

  return { subscribe, getSnapshot, ensureLoaded, reload, save, remove };
}

export type WorkspaceLibraryStore = ReturnType<typeof createWorkspaceLibraryStore>;
