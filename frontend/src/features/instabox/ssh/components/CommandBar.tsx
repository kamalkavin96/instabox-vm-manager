import { useState } from 'react';
import { Keyboard, Play, Radio, Square, Terminal as TerminalIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TargetScope } from '../types/terminal.types';
import { MAX_INPUT_CHARS, normalizeCommand, QUICK_COMMANDS } from '../utils/terminal.utils';

interface Props {
  scope: TargetScope;
  onScope: (scope: TargetScope) => void;
  targetCount: number;
  broadcastCount: number;
  onBroadcast: () => void;
  onSend: (text: string) => void;
}

export default function CommandBar(p: Readonly<Props>) {
  const [command, setCommand] = useState('');
  const canSend = p.targetCount > 0 && command.trim().length > 0;
  const execute = () => { if (canSend) p.onSend(normalizeCommand(command)); };
  return (
    <section className="rounded-lg border bg-card p-3 space-y-2.5" aria-label="Fleet command composer">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold"><Keyboard className="size-4 text-muted-foreground" /> Command targets</span>
          <div className="flex rounded-md border p-0.5" role="group" aria-label="Command target scope">
            {([['focused', 'Focused'], ['selected', 'Selected'], ['all', 'All open']] as const).map(([value, label]) => (
              <Button key={value} size="xs" variant={p.scope === value ? 'secondary' : 'ghost'} aria-pressed={p.scope === value} disabled={p.broadcastCount > 0} onClick={() => p.onScope(value)}>{label}</Button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">{p.targetCount} socket{p.targetCount === 1 ? '' : 's'} open</span>
        </div>
        <Button size="sm" variant={p.broadcastCount ? 'destructive' : 'outline'} aria-pressed={p.broadcastCount > 0}
          disabled={!p.broadcastCount && p.targetCount < 2} onClick={p.onBroadcast}>
          <Radio className="size-3.5" /> {p.broadcastCount ? `Stop broadcast (${p.broadcastCount})` : 'Broadcast typing'}
        </Button>
      </div>
      {p.broadcastCount > 0 && <div role="status" className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-800 dark:text-amber-200">Broadcast armed. Ordinary typing and Enter in an armed terminal are mirrored to its fixed target set. Stop broadcast before entering credentials.</div>}
      <div className="flex min-w-0 flex-wrap gap-1.5">
        {QUICK_COMMANDS.map((c) => <Button key={c.label} size="xs" variant="outline" title={c.command} onClick={() => setCommand(c.command)}>{c.label}</Button>)}
      </div>
      <div className="flex flex-col gap-2 lg:flex-row">
        <textarea aria-label="Terminal command" placeholder="Enter a command… (Ctrl/⌘ + Enter to send)" value={command}
          maxLength={MAX_INPUT_CHARS - 1} rows={2}
          className="min-w-0 flex-1 resize-y rounded-md border bg-background p-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); execute(); } }} />
        <div className="flex flex-wrap items-start gap-1.5">
          <Button size="sm" disabled={!canSend} onClick={execute}><Play className="size-3.5" /> Send & Enter</Button>
          <Button size="sm" variant="outline" disabled={!p.targetCount || !command.length} onClick={() => p.onSend(command)}><TerminalIcon className="size-3.5" /> Send text</Button>
          <Button size="sm" variant="outline" disabled={!p.targetCount} onClick={() => p.onSend('\x03')} className={cn('text-muted-foreground')}><Square className="size-3" /> Ctrl+C</Button>
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground">Sends input to live shells, not a background job. Shell prompts and results appear in each terminal.</p>
    </section>
  );
}
