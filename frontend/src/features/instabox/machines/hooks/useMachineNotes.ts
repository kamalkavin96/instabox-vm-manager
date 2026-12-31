import { useEffect, useRef, useState } from 'react';
import {
  useGetInstaboxMachineNoteQuery,
  useSaveInstaboxMachineNoteMutation,
  type MachineNote,
} from '../services/machineNotesApi';
import { normalizeMachineNote, noteRevisionMatches, MACHINE_NOTE_MAX_LENGTH } from '../utils/machineNotes';

interface Draft {
  text: string;
  original: string;
  revision: number | null;
}

export function useMachineNotes(machineId: string, active = true) {
  const query = useGetInstaboxMachineNoteQuery(machineId, {
    skip: !active,
    refetchOnMountOrArgChange: true,
  });
  const [saveNote, mutation] = useSaveInstaboxMachineNoteMutation();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saved, setSaved] = useState<MachineNote | null>(null);
  const [error, setError] = useState('');
  const [serverConflict, setServerConflict] = useState(false);
  const submitting = useRef(false);

  const fetched = query.currentData;
  const latest = saved && (!fetched || (saved.revision ?? -1) > (fetched.revision ?? -1))
    ? saved : fetched;
  const text = draft?.text ?? latest?.notes ?? '';
  const dirty = draft !== null && normalizeMachineNote(draft.text) !== normalizeMachineNote(draft.original);
  const conflict = serverConflict || Boolean(dirty && draft && latest
    && !noteRevisionMatches(draft.revision, latest.revision ?? null));
  const busy = mutation.isLoading;
  const ready = Boolean(latest) && !query.isError;

  useEffect(() => {
    if (!dirty) return;
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [dirty]);

  function change(value: string) {
    if (busy || !latest) return;
    if (draft) {
      setDraft({ ...draft, text: value });
    } else {
      setDraft({ text: value, original: latest.notes, revision: latest.revision ?? null });
    }
    setError('');
  }

  async function save() {
    if (!draft || !dirty || !ready || conflict || submitting.current || text.length > MACHINE_NOTE_MAX_LENGTH) return;
    submitting.current = true;
    setError('');
    try {
      const result = await saveNote({
        machineId,
        notes: normalizeMachineNote(draft.text),
        expectedRevision: draft.revision,
      }).unwrap();
      setSaved(result);
      setDraft(null);
      setServerConflict(false);
    } catch (cause: unknown) {
      if (typeof cause === 'object' && cause !== null && 'status' in cause && cause.status === 409) {
        setServerConflict(true);
        setError('Another edit changed these notes. Copy your draft, then reload the latest notes.');
        void query.refetch();
      } else {
        setError('Unable to save notes. Your draft is retained. Please try again.');
      }
    } finally {
      submitting.current = false;
    }
  }

  async function reload() {
    if (busy || submitting.current) return;
    if (dirty && !window.confirm('Discard unsaved edits and load the latest notes?')) return;
    setError('');
    try {
      await query.refetch().unwrap();
      setDraft(null);
      setSaved(null);
      setServerConflict(false);
    } catch {
      setError('Unable to reload notes. Your draft has been retained.');
    }
  }

  function revert() {
    if (busy || conflict) return;
    setDraft(null);
    setError('');
  }

  return {
    text, dirty, conflict, busy, ready, error,
    loading: query.isLoading || query.isFetching,
    loadFailed: query.isError,
    updatedAt: latest?.updatedAt ?? null,
    change, save, reload, revert,
  };
}

export type MachineNotesModel = ReturnType<typeof useMachineNotes>;
