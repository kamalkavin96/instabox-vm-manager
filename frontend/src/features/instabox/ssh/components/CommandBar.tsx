import { useMemo, useState } from 'react';
import { Keyboard, Package, Play, Radio, Terminal as TerminalIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TargetScope } from '../types/terminal.types';
import type { LibraryItem, LibraryKind } from '../types/library.types';
import { MAX_INPUT_CHARS, normalizeCommand } from '../utils/terminal.utils';
import QuickStrip from './QuickStrip';

interface Props {
  scope: TargetScope;
  onScope: (scope: TargetScope) => void;
  targetCount: number;
  broadcastCount: number;
  onBroadcast: () => void;
  onSend: (text: string) => void;
  items: LibraryItem[];
  libraryLoading: boolean;
  libraryError: string;
  onLibrary: (kind: LibraryKind) => void;
  onRun: (item: LibraryItem) => void;
}

export default function CommandBar(p: Readonly<Props>) {
  const [command, setCommand] = useState('');
  const canSend = p.targetCount > 0 && command.trim().length > 0;
  const execute = () => { if (canSend) p.onSend(normalizeCommand(command)); };
  const commands=useMemo(()=>p.items.filter(i=>i.kind==='command'&&i.pinned).sort((a,b)=>{
    const priority=['htop','Disk','Memory','Docker','Health snapshot','Uptime','Ports'];
    const rank=(name:string)=>priority.includes(name)?priority.indexOf(name):100;
    return rank(a.name)-rank(b.name)||a.name.localeCompare(b.name);
  }),[p.items]);
  const shortcuts=useMemo(()=>p.items.filter(i=>i.kind==='shortcut'&&i.pinned).sort((a,b)=>{
    const priority=['Ctrl+C','Ctrl+D','Ctrl+Z','Ctrl+L','Ctrl+R','Esc','Tab','Enter'];
    const rank=(key:string)=>priority.includes(key)?priority.indexOf(key):100;
    return rank(a.content)-rank(b.content)||a.name.localeCompare(b.name);
  }),[p.items]);
  return (
    <section className="rounded-lg border border-sky-500/20 bg-card p-2 space-y-1.5" aria-label="Fleet command composer">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">Targets</span>
        <div className="flex rounded-md border p-0.5" role="group" aria-label="Command target scope">
          {([['focused', 'Focused'], ['selected', 'Selected'], ['all', 'All open']] as const).map(([value,label]) => (
            <Button key={value} size="xs" className={p.scope===value?'bg-sky-500/15 text-sky-700 dark:text-sky-300':''} variant={p.scope===value?'secondary':'ghost'} aria-pressed={p.scope===value} disabled={p.broadcastCount>0} onClick={()=>p.onScope(value)}>{label}</Button>
          ))}
        </div>
        <span className="text-xs text-emerald-600 dark:text-emerald-400">{p.targetCount} connected</span>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          <Button size="sm" variant="outline" className="border-violet-500/30 text-violet-700 dark:text-violet-300" onClick={()=>p.onLibrary('software')}><Package className="size-3.5"/> Software recipes</Button>
          <Button size="sm" variant={p.broadcastCount?'destructive':'outline'} aria-pressed={p.broadcastCount>0} disabled={!p.broadcastCount&&p.targetCount<2} onClick={p.onBroadcast}><Radio className="size-3.5"/>{p.broadcastCount?'Stop broadcast ('+p.broadcastCount+')':'Broadcast'}</Button>
        </div>
      </div>
      {p.broadcastCount>0&&<div role="status" className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-xs text-amber-800 dark:text-amber-200">Broadcast armed. Stop before entering sensitive input.</div>}
      <div className="flex min-w-0 items-center gap-1"><Button size="xs" variant="ghost" onClick={()=>p.onLibrary('command')} className="shrink-0 text-sky-700 dark:text-sky-300"><TerminalIcon className="size-3.5"/> Commands</Button><QuickStrip items={commands} disabled={!p.targetCount||p.libraryLoading||!!p.libraryError} onRun={p.onRun} onMore={()=>p.onLibrary('command')} label="More commands"/></div>
      <div className="flex min-w-0 items-center gap-1"><Button size="xs" variant="ghost" onClick={()=>p.onLibrary('shortcut')} className="shrink-0 text-violet-700 dark:text-violet-300"><Keyboard className="size-3.5"/> Controls</Button><QuickStrip items={shortcuts} disabled={!p.targetCount||p.libraryLoading||!!p.libraryError} onRun={p.onRun} onMore={()=>p.onLibrary('shortcut')} label="More shortcuts"/></div>
      {p.libraryError&&<p className="text-xs text-amber-700 dark:text-amber-300">Saved library unavailable. Open Commands to retry. Manual shell input still works.</p>}
      <div className="flex flex-wrap items-start gap-1.5">
        <textarea aria-label="Terminal command" placeholder="Enter command… (Ctrl/⌘ + Enter)" value={command} maxLength={MAX_INPUT_CHARS-1} rows={1} className="min-w-40 flex-1 resize-y rounded-md border bg-background px-2 py-1.5 font-mono text-xs focus-visible:ring-2 focus-visible:ring-sky-500" onChange={e=>setCommand(e.target.value)} onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();execute();}}}/>
        <Button size="sm" disabled={!canSend} onClick={execute}><Play className="size-3.5"/> Send & Enter</Button>
        <Button size="sm" variant="outline" disabled={!p.targetCount||!command.length} onClick={()=>p.onSend(command)}>Send text</Button>
      </div>
    </section>
  );
}
