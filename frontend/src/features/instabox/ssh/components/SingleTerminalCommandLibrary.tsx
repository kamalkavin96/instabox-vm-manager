import { useRef, useState } from 'react';
import { AlertCircle, Loader2, Package, Terminal as TerminalIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import LibraryDialog from './LibraryDialog';
import ActionConfirmDialog from './ActionConfirmDialog';
import { useWorkspaceLibrary } from '../hooks/useWorkspaceLibrary';
import type { LibraryItem } from '../types/library.types';
import type { PendingAction } from '../types/terminal.types';
import { normalizeCommand, MAX_INPUT_CHARS } from '../utils/terminal.utils';
import { MAX_RECIPE_WIRE_BYTES, recipeInput, recipeSource } from '../utils/library.utils';
import { dispatchConfirmedCommand, type SingleTerminalCommandSession } from '../utils/singleTerminalCommand';

interface Props {
  machineId: string;
  machineName?: string;
  connected: boolean;
  getSession: () => SingleTerminalCommandSession | null;
}

type PickerKind = 'command' | 'software';

interface PendingCommand {
  session: SingleTerminalCommandSession;
  action: PendingAction & { kind: 'send'; text: string };
}

/** Preloads one shared, authenticated library as soon as this terminal mounts. */
export default function SingleTerminalCommandLibrary({
  machineId, machineName, connected, getSession,
}: Readonly<Props>) {
  const library = useWorkspaceLibrary();
  const [open, setOpen] = useState<PickerKind | null>(null);
  const [pending, setPending] = useState<PendingCommand | null>(null);
  const pendingRef = useRef<PendingCommand | null>(null);

  function clearPending() {
    pendingRef.current = null;
    setPending(null);
  }

  function requestCommand(item: LibraryItem, step?: number) {
    if (item.kind !== 'command' && item.kind !== 'software') return;
    const session = getSession();
    if (!connected || !session || session.machineId !== machineId) {
      toast.error('Connect to this VM terminal before running an item.');
      return;
    }
    if (library.loading || library.error || library.busy) {
      toast.error('Library is unavailable or busy. Please try again.');
      return;
    }
    try {
      let preview: string;
      let text: string;
      // Exactly the same recipe/script encoding and limits as SSH Workspace.
      if (item.kind === 'software') {
        preview = recipeSource(item, step);
        text = recipeInput(preview);
      } else {
        preview = item.content;
        if (!preview.trim()) throw new Error('Command is empty.');
        if (new TextEncoder().encode(preview).length > MAX_RECIPE_WIRE_BYTES) {
          throw new Error('Command exceeds the safe live-shell paste limit. Use a software recipe split into steps.');
        }
        text = normalizeCommand(preview);
      }
      if (!text || text.length > MAX_INPUT_CHARS) {
        throw new Error('Input exceeds the terminal message limit.');
      }
      const next: PendingCommand = {
        session,
        action: {
          kind: 'send',
          targets: [{ id: machineId, name: machineName || machineId }],
          title: item.name + ' · v' + item.version + (step !== undefined ? ' · ' + item.steps[step].title : ''),
          preview,
          text,
        },
      };
      pendingRef.current = next;
      setPending(next);
      setOpen(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Cannot run item.');
    }
  }

  function confirmCommand() {
    const next = pendingRef.current;
    clearPending();
    if (!next) return;
    const result = dispatchConfirmedCommand(next.session, getSession(), machineId, next.action.text);
    if (result === 'queued') {
      toast.success('Input queued to this VM terminal.');
      window.requestAnimationFrame(() => {
        if (getSession() === next.session) next.session.focus();
      });
    } else if (result === 'session-changed') {
      toast.warning('Terminal session changed. Select and confirm the item again.');
    } else {
      toast.error('Input was not queued. Check the terminal connection and try again.');
    }
  }

  const targetCount = connected && !library.loading && !library.error ? 1 : 0;
  const loading = library.loading;
  const failed = Boolean(library.error);
  const toolbarItems = [
    { kind: 'command', label: 'Commands', icon: TerminalIcon, color: 'text-sky-700 dark:text-sky-300' },
    { kind: 'software', label: 'Software Recipes', icon: Package, color: 'text-violet-700 dark:text-violet-300' },
  ] as const;

  return <>
    {toolbarItems.map(({ kind, label, icon: Icon, color }) => <Button
      key={kind}
      type="button"
      size="sm"
      variant="outline"
      disabled={loading}
      aria-busy={loading}
      title={loading ? 'Loading saved library…' : failed ? 'Library could not load. Open to retry.' : 'Open ' + label}
      aria-label={loading ? 'Loading ' + label : 'Open ' + label}
      className={failed ? 'text-red-600 dark:text-red-400' : color}
      onClick={() => setOpen(kind)}
    >
      {loading ? <Loader2 className="size-3.5 animate-spin" /> :
        failed ? <AlertCircle className="size-3.5" /> : <Icon className="size-3.5" />}
      {label}
    </Button>)}
    {open && <LibraryDialog
      key={open}
      kind={open}
      items={library.items}
      loading={library.loading}
      busy={library.busy}
      error={library.error}
      targetCount={targetCount}
      onClose={() => setOpen(null)}
      onReload={() => void library.reload()}
      onSave={library.save}
      onDelete={library.remove}
      onRun={requestCommand}
    />}
    <ActionConfirmDialog
      action={pending?.action ?? null}
      onCancel={clearPending}
      onConfirm={confirmCommand}
    />
  </>;
}
