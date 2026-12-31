import { useId, useState } from 'react';
import { Copy, Loader2, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { MachineNotesModel } from '../hooks/useMachineNotes';
import { countMachineNoteLines, MACHINE_NOTE_MAX_LENGTH } from '../utils/machineNotes';

export default function MachineNotesEditor({ model, compact = false }: Readonly<{
  model: MachineNotesModel;
  compact?: boolean;
}>) {
  const inputId = useId();
  const [copyStatus, setCopyStatus] = useState('');
  const { text, dirty, busy, conflict, ready } = model;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus('Copied notes');
    } catch {
      setCopyStatus('Copy failed. Select the text to copy it manually.');
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium">Machine notes</label>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" disabled={!text} onClick={() => void copy()}>
            <Copy className="text-blue-500" /> Copy
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={busy || model.loading}
            onClick={() => void model.reload()}>
            <RotateCcw className="text-sky-500" /> Reload
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={!dirty || busy || conflict} onClick={model.revert}>
            <RotateCcw /> Revert
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={!text || !ready || busy}
            onClick={() => model.change('')}>
            <Trash2 className="text-red-500" /> Clear
          </Button>
          <Button type="button" size="sm"
            disabled={!dirty || !ready || busy || conflict || text.length > MACHINE_NOTE_MAX_LENGTH}
            onClick={() => void model.save()}>
            {busy ? <Loader2 className="animate-spin" /> : <Save />} {busy ? 'Saving…' : 'Save notes'}
          </Button>
        </div>
      </div>

      {model.loading && !ready && !model.loadFailed && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="size-4 animate-spin" /> Loading notes…
        </p>
      )}
      {model.loadFailed && <p role="alert" className="text-sm text-red-600 dark:text-red-400">
        Unable to load the saved notes. Reload to try again.
      </p>}
      {conflict && <p role="alert" className="text-sm text-amber-600 dark:text-amber-400">
        The saved notes have changed. Copy your draft before reloading to avoid losing it.
      </p>}
      {model.error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{model.error}</p>}

      <Textarea id={inputId} value={text} onChange={(event) => model.change(event.target.value)}
        disabled={!ready || busy} maxLength={MACHINE_NOTE_MAX_LENGTH}
        placeholder="Write setup instructions, software details, reminders or other notes about this VM…"
        className={compact ? 'min-h-[240px] max-h-[46vh] resize-y font-mono' : 'min-h-[360px] max-h-[70vh] resize-y font-mono'}
        spellCheck={false} />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{countMachineNoteLines(text).toLocaleString()} lines · {text.length.toLocaleString()} characters</span>
        <span role="status">
          {dirty ? <span className="text-amber-600 dark:text-amber-400">Unsaved changes</span>
            : model.updatedAt ? 'Last saved: ' + new Date(model.updatedAt).toLocaleString()
              : ready ? 'No notes saved yet' : ''}
        </span>
      </div>
      {copyStatus && <p role="status" className="text-xs text-muted-foreground">{copyStatus}</p>}
    </div>
  );
}
