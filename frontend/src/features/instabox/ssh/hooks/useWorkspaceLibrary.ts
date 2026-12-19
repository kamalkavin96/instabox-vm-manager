import { useCallback, useEffect, useRef, useState } from 'react';
import type { LibraryDraft, LibraryItem } from '../types/library.types';
import { libraryError, workspaceLibraryApi } from '../services/workspaceLibraryApi';

export function useWorkspaceLibrary() {
  const [items,setItems] = useState<LibraryItem[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const lock = useRef(false);
  const request = useRef<AbortController | null>(null);
  const reload = useCallback(async () => {
    request.current?.abort();
    const ctl = new AbortController();
    request.current = ctl;
    setLoading(true); setError('');
    try {
      const list = await workspaceLibraryApi.load(ctl.signal);
      if (!ctl.signal.aborted) setItems(list);
    } catch (e) {
      if (!ctl.signal.aborted) { setItems([]); setError(libraryError(e)); }
    } finally {
      if (!ctl.signal.aborted) setLoading(false);
    }
  },[]);
  useEffect(() => { void reload(); return () => request.current?.abort(); },[reload]);
  const save = async (draft: LibraryDraft,id?: string) => {
    if (lock.current || loading) throw new Error('Library is busy');
    lock.current = true; setBusy(true);
    try {
      const saved = await workspaceLibraryApi.save(draft,id);
      setItems(old => [...old.filter(i => i.id !== saved.id),saved]);
      return saved;
    } finally { lock.current = false; setBusy(false); }
  };
  const remove = async (item: LibraryItem) => {
    if (lock.current || loading) throw new Error('Library is busy');
    lock.current = true; setBusy(true);
    try { await workspaceLibraryApi.remove(item.id,item.revision); setItems(old => old.filter(i=>i.id!==item.id)); }
    finally { lock.current = false; setBusy(false); }
  };
  return {items,loading,error,busy,reload,save,remove};
}
