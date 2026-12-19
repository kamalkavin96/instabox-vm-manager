import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import type { PendingAction } from '../types/terminal.types';

interface Props {
  action: PendingAction | null;
  onCancel: () => void;
  onConfirm: () => void;
}

const TITLES = {
  open: 'Open terminal sessions',
  send: 'Confirm terminal input',
  broadcast: 'Arm broadcast typing',
  close: 'Close terminal sessions',
  reconnect: 'Reconnect terminal sessions',
  disconnect: 'Disconnect terminal sessions',
} as const;

export default function ActionConfirmDialog({ action, onCancel, onConfirm }: Readonly<Props>) {
  return (
    <Dialog open={!!action} onOpenChange={(open) => { if (!open) onCancel(); }}>
      {action && (
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="size-5 text-amber-500" />{action.title || TITLES[action.kind]}</DialogTitle>
            <DialogDescription>
              {action.kind === 'open' ? 'Each machine opens a separate interactive SSH session.' :
               action.kind === 'broadcast' ? 'Your ordinary typing will be mirrored to the fixed set below. Stop broadcast before passwords or sensitive input.' :
               action.kind === 'close' ? 'Closing disconnects the SSH sessions and discards the local terminal scrollback.' :
               action.kind === 'reconnect' ? 'Existing shells are closed and replaced with new SSH sessions.' :
               action.kind === 'disconnect' ? 'The remote SSH sessions will be closed; panes remain available for reconnecting.' :
               'Confirm the targets and content. Input is sent to live shells; ensure they are at the expected prompt. Queued input is not execution success.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 min-w-0">
            <p className="text-xs font-medium">{action.targets.length} targets</p>
            <ul className="max-h-32 divide-y overflow-auto rounded-md border">
              {action.targets.map((t) => <li key={t.id} className="p-2 text-xs truncate" title={t.id}>{t.name}</li>)}
            </ul>
            {action.kind === 'send' && <pre className="max-h-40 overflow-auto rounded-md bg-muted p-2 whitespace-pre-wrap break-all text-xs">{action.preview ?? (action.text === '\x03' ? 'Ctrl+C (interrupt)' : action.text?.replace(/\r/g, '\n'))}</pre>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onCancel}>Cancel</Button>
            <Button variant={(action.kind === 'close' || action.kind === 'disconnect') ? 'destructive' : 'default'} onClick={onConfirm}>Confirm {action.kind === 'send' ? 'send' : action.kind}</Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
