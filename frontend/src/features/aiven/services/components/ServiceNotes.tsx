import { useRef, useState } from 'react';
import { FileText, Info, Loader2, Pencil, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { AivenService } from '../types/aivenService.types';
import { useUpdateAivenServiceNotesMutation } from '../services/aivenServiceApi';
import { getServiceErrorMessage } from '../utils/service.utils';
import { hasServiceNotes, serviceNotesPreview } from '../utils/serviceNotes.utils';

interface NotesActionProps {
  service: AivenService;
  disabled?: boolean;
  onOpen: () => void;
}

export function ServiceNotesIndicator({ service, disabled, onOpen }: Readonly<NotesActionProps>) {
  const hasNotes = hasServiceNotes(service.notes);
  const label = hasNotes ? 'View service notes' : 'Add service notes';
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className={cn(
          'size-6 shrink-0', hasNotes ? 'text-blue-600 dark:text-blue-400' : 'text-muted-foreground'
        )} disabled={disabled} aria-label={label + ': ' + service.serviceName}
          onClick={event => { event.stopPropagation(); onOpen(); }}>
          <Info className="size-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function ServiceNotesCell({ service, disabled, onOpen }: Readonly<NotesActionProps>) {
  const preview = serviceNotesPreview(service.notes);
  return (
    <button type="button" disabled={disabled} title={preview ? 'View full notes' : 'Add notes'}
      aria-label={(preview ? 'View notes for ' : 'Add notes for ') + service.serviceName}
      className={cn('block w-40 max-w-full truncate text-left text-xs hover:underline disabled:opacity-50',
        preview ? 'text-foreground' : 'text-muted-foreground')}
      onClick={event => { event.stopPropagation(); onOpen(); }}>
      {preview || 'Add notes'}
    </button>
  );
}

interface DialogProps {
  service: AivenService;
  startEditing?: boolean;
  onClose: () => void;
}

export function ServiceNotesDialog({ service, startEditing = false, onClose }: Readonly<DialogProps>) {
  const original = service.notes ?? '';
  const [editing, setEditing] = useState(startEditing || !hasServiceNotes(original));
  const [draft, setDraft] = useState(original);
  const [error, setError] = useState('');
  const [updateNotes, { isLoading }] = useUpdateAivenServiceNotesMutation();
  const saving = useRef(false);
  const changed = draft !== original;

  function close() {
    if (saving.current || isLoading) return;
    if (editing && changed && !window.confirm('Discard unsaved notes?')) return;
    onClose();
  }

  async function save() {
    if (saving.current || isLoading || !changed) return;
    saving.current = true;
    setError('');
    try {
      await updateNotes({ id: service.id, notes: draft }).unwrap();
      toast.success(hasServiceNotes(draft) ? 'Service notes saved' : 'Service notes cleared');
      onClose();
    } catch (failure) {
      setError(getServiceErrorMessage(failure));
    } finally {
      saving.current = false;
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open) close(); }}>
      <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto"
        showCloseButton={!isLoading}
        onEscapeKeyDown={event => { if (saving.current) event.preventDefault(); }}
        onInteractOutside={event => { if (saving.current) event.preventDefault(); }}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-7">
            <FileText className="size-5 shrink-0 text-blue-600 dark:text-blue-400" />
            {editing ? 'Edit service notes' : 'Service notes'}
          </DialogTitle>
          <DialogDescription className="break-all">
            {service.serviceName} · {service.projectId}
          </DialogDescription>
        </DialogHeader>
        <div className="min-w-0 space-y-2">
          {editing ? (
            <>
              <label htmlFor="aiven-service-notes" className="block text-xs font-medium">Notes</label>
              <Textarea id="aiven-service-notes" value={draft}
                onChange={event => setDraft(event.target.value)} disabled={isLoading}
                className="min-h-52 max-h-[52dvh] resize-y overflow-y-auto whitespace-pre-wrap"
                placeholder={'Application: Infrastructure Manager\nDatabase: infra_db\nUsage: Backend application storage'}
                rows={11} />
              <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                <span>Stored locally. Do not include passwords or API keys.</span>
                <span className="tabular-nums">{draft.length.toLocaleString()} characters</span>
              </div>
            </>
          ) : (
            <div tabIndex={0} className="min-h-24 max-h-[52dvh] overflow-auto rounded-md border bg-muted/20 p-3 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm">
              {original}
            </div>
          )}
          {error && <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-2 text-xs text-destructive break-words">{error}</div>}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={isLoading} onClick={close}>{editing ? 'Cancel' : 'Close'}</Button>
          {editing ? (
            <Button type="button" disabled={isLoading || !changed} onClick={() => { void save(); }}>
              {isLoading ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              {isLoading ? 'Saving…' : 'Save notes'}
            </Button>
          ) : (
            <Button type="button" onClick={() => setEditing(true)}><Pencil className="size-4" />Edit notes</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
