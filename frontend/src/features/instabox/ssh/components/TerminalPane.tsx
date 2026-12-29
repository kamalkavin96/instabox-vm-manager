import { Check, Maximize2, Minimize2, RefreshCw, Unplug, X, Eraser } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Machine } from '../../machines/types/machine.types';
import type { TerminalHandle, TerminalStatus } from '../types/terminal.types';
import { useTerminalSession } from '../hooks/useTerminalSession';

interface Props {
  machine: Machine;
  fontSize: number;
  height: number;
  selected: boolean;
  focused: boolean;
  maximized: boolean;
  hidden: boolean;
  onSelect: () => void;
  onFocus: () => void;
  onMaximize: () => void;
  onClose: () => void;
  onStatus: (id: string, status: TerminalStatus) => void;
  onTyping: (id: string, data: string) => void;
  register: (id: string, handle: TerminalHandle | null) => void;
  action: (id: string, action: 'reconnect' | 'disconnect' | 'clear') => void;
}

const STATUS: Record<TerminalStatus, { label: string; dot: string }> = {
  queued: { label: 'Queued', dot: 'bg-sky-500' },
  connecting: { label: 'Connecting', dot: 'bg-amber-500 animate-pulse' },
  'waiting-output': { label: 'Waiting for output', dot: 'bg-amber-500 animate-pulse' },
  connected: { label: 'Terminal open', dot: 'bg-emerald-500' },
  disconnected: { label: 'Disconnected', dot: 'bg-muted-foreground' },
  error: { label: 'Error', dot: 'bg-red-500' },
};

export default function TerminalPane(p: Readonly<Props>) {
  const id = p.machine.machineId;
  const { hostRef, status } = useTerminalSession({
    machineId: id, fontSize: p.fontSize, onStatus: p.onStatus,
    onTyping: p.onTyping, register: p.register,
  });
  const name = p.machine.name || id;
  const badge = STATUS[status];
  return (
    <section
      aria-label={`${name} terminal`}
      className={cn(
        'min-w-0 overflow-hidden rounded-lg border bg-card flex flex-col',
        p.focused ? 'border-sky-500 ring-1 ring-sky-500/20' : p.selected ? 'border-emerald-500/50' : 'border-border',
        p.maximized && 'col-span-full',
      )}
      style={{ height: p.maximized ? Math.max(p.height, 560) : p.height, display: p.hidden ? 'none' : undefined }}
      onFocusCapture={p.onFocus}
      onPointerDownCapture={p.onFocus}
    >
      <header className={cn("flex min-w-0 shrink-0 flex-wrap items-center gap-1.5 border-b px-2 py-1.5",p.focused?"bg-sky-500/10":p.selected?"bg-emerald-500/10":"bg-muted/30")}>
        <button
          type="button"
          aria-label={`Select ${name} as a command target`}
          aria-pressed={p.selected}
          onClick={p.onSelect}
          className={cn('grid size-6 shrink-0 place-items-center rounded border focus-visible:ring-2 focus-visible:ring-ring', p.selected && 'bg-primary text-primary-foreground')}
          title="Select as target"
        >{p.selected && <Check className="size-3.5" />}</button>
        <div className="min-w-0 flex-1">
          <p title={id} className="truncate text-xs font-semibold">{name}</p>
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground" role="status">
            <span className={cn('size-1.5 rounded-full', badge.dot)} />{badge.label}
          </span>
        </div>
        <div className="flex shrink-0 gap-0.5">
          <Button variant="ghost" size="icon-sm" title="Reconnect (new shell)" aria-label={`Reconnect ${name}`} onClick={() => p.action(id, 'reconnect')}><RefreshCw className="size-3.5" /></Button>
          <Button variant="ghost" size="icon-sm" title="Disconnect" aria-label={`Disconnect ${name}`} disabled={status === 'disconnected'} onClick={() => p.action(id, 'disconnect')}><Unplug className="size-3.5" /></Button>
          <Button variant="ghost" size="icon-sm" title="Clear scrollback locally" aria-label={`Clear ${name} scrollback`} onClick={() => p.action(id, 'clear')}><Eraser className="size-3.5" /></Button>
          <Button variant="ghost" size="icon-sm" title={p.maximized ? 'Restore grid' : 'Maximize'} aria-label={p.maximized ? 'Restore grid' : `Maximize ${name}`} onClick={p.onMaximize}>
            {p.maximized ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          </Button>
          <Button variant="ghost" size="icon-sm" className="hover:text-destructive" title="Close terminal" aria-label={`Close ${name}`} onClick={p.onClose}><X className="size-3.5" /></Button>
        </div>
      </header>
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#0b1019]">
        <div ref={hostRef} className="absolute inset-2" />
      </div>
    </section>
  );
}
