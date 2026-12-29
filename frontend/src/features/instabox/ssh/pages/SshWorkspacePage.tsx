import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CheckSquare, Columns3, ArrowUpDown, Maximize2, Minimize2, ClipboardList, Minus, Plus, RefreshCw, Server, Terminal as TerminalIcon,
  Unplug, X, ZoomIn, ZoomOut,
} from 'lucide-react';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { useGetMachinesQuery } from '../../machines/services/machineApi';
import { useGetOrganizationsQuery } from '../../organizations/services/organizationApi';
import type { Machine } from '../../machines/types/machine.types';
import { isMachineRunning } from '../../machines/utils/machine.utils';
import MachinePicker from '../components/MachinePicker';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import LibraryDialog from '../components/LibraryDialog';
import { useWorkspaceLibrary } from '../hooks/useWorkspaceLibrary';
import type { LibraryItem, LibraryKind } from '../types/library.types';
import { recipeInput, recipeSource, shortcutSequence } from '../utils/library.utils';
import TerminalPane from '../components/TerminalPane';
import CommandBar from '../components/CommandBar';
import ActionConfirmDialog from '../components/ActionConfirmDialog';
import type { BroadcastState, PendingAction, TargetScope, TerminalHandle, TerminalStatus } from '../types/terminal.types';
import { canMirrorTyping, eligibleTargetIds, parseWorkspaceIds, normalizeCommand, MAX_INPUT_CHARS } from '../utils/terminal.utils';

const EMPTY_MACHINES: Machine[] = [];

export default function SshWorkspacePage() {
  const [params, setParams] = useSearchParams();
  const machinesQuery = useGetMachinesQuery(undefined, { refetchOnMountOrArgChange: true });
  const organizationsQuery = useGetOrganizationsQuery();
  const machines = Array.isArray(machinesQuery.data) ? machinesQuery.data : EMPTY_MACHINES;
  const organizations = organizationsQuery.data ?? [];
  const machineMap = useMemo(() => new Map(machines.map((m) => [m.machineId, m])), [machines]);

  // A URL remembers IDs but does not automatically open SSH sessions.
  const [restoreIds, setRestoreIds] = useState(() => parseWorkspaceIds(params));
  const [opened, setOpened] = useState<Machine[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [focused, setFocused] = useState<string | null>(null);
  const [maximized, setMaximized] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const library = useWorkspaceLibrary();
  const [libraryKind, setLibraryKind] = useState<LibraryKind | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [receipt, setReceipt] = useState<{ id: string; name: string; queued: boolean }[]>([]);
  const [showReceipt, setShowReceipt] = useState(false);
  const [scope, setScope] = useState<TargetScope>('focused');
  const [columns, setColumns] = useState(0);
  const [font, setFont] = useState(13);
  const [paneHeight, setPaneHeight] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(() => window.innerHeight);
  useEffect(() => { const update = () => setViewportHeight(window.innerHeight); window.addEventListener('resize', update); return () => window.removeEventListener('resize', update); }, []);
  const [statuses, setStatuses] = useState<Record<string, TerminalStatus>>({});
  const [broadcast, setBroadcast] = useState<BroadcastState | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);

  const handles = useRef(new Map<string, TerminalHandle>());
  const statusRef = useRef<Record<string, TerminalStatus>>({});
  const versions = useRef<Record<string, number>>({});
  const broadcastRef = useRef<BroadcastState | null>(null);

  const openIds = opened.map((m) => m.machineId);
  const openMap = new Map(opened.map((m) => [m.machineId, m]));
  const targetIds = eligibleTargetIds(scope, openIds, selected, focused, statuses);
  const scopedPaneIds = openIds.filter((id) => scope === 'all' || (scope === 'selected' && selected.includes(id)) || (scope === 'focused' && focused === id));
  const connectedCount = openIds.filter((id) => statuses[id] === 'connected').length;
  const queuedCount = openIds.filter((id) => !statuses[id] || statuses[id] === 'queued').length;
  const connectingCount = openIds.filter((id) => statuses[id] === 'connecting').length;
  const waitingOutputCount = openIds.filter((id) => statuses[id] === 'waiting-output').length;
  const failedIds = openIds.filter((id) => statuses[id] === 'error');
  const toTarget = (id: string) => ({ id, name: (openMap.get(id) || machineMap.get(id))?.name || id });

  const disarm = useCallback(() => {
    broadcastRef.current = null;
    setBroadcast(null);
  }, []);

  const register = useCallback((id: string, handle: TerminalHandle | null) => {
    if (handle) {
      handles.current.set(id, handle);
      versions.current[id] = (versions.current[id] ?? 0) + 1;
    } else {
      handles.current.delete(id);
      if (broadcastRef.current?.ids.includes(id)) disarm();
    }
  }, [disarm]);

  const onStatus = useCallback((id: string, status: TerminalStatus) => {
    statusRef.current = { ...statusRef.current, [id]: status };
    setStatuses(statusRef.current);
    if (status !== 'connected' && broadcastRef.current?.ids.includes(id)) disarm();
  }, [disarm]);

  const onTyping = useCallback((sourceId: string, data: string) => {
    const armed = broadcastRef.current;
    if (!armed || !armed.ids.includes(sourceId) || !canMirrorTyping(data)) return;
    if (armed.ids.some((id) => statusRef.current[id] !== 'connected' ||
      versions.current[id] !== armed.sessionVersions[id] || !handles.current.has(id))) {
      disarm();
      toast.warning('Broadcast stopped: a target session changed.');
      return;
    }
    // No retries or feedback loops: sendText writes directly to the socket.
    const failed = armed.ids.filter((id) => id !== sourceId && !handles.current.get(id)?.sendText(data));
    if (failed.length) {
      disarm();
      toast.warning(`Broadcast stopped. Input could not be sent to ${failed.length} target(s).`);
    }
  }, [disarm]);

  const updateWorkspaceUrl = (ids: string[]) => {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete('vm');
      ids.forEach((id) => next.append('vm', id));
      return next;
    }, { replace: true });
  };

  const readyToOpen = (id: string) => {
    const m = machineMap.get(id);
    return !!m && !openMap.has(id) && isMachineRunning(m.state) && m.runtimeReady !== false;
  };

  const openNow = (ids: string[]) => {
    const eligible = [...new Set(ids)].filter(readyToOpen);
    const accepted = eligible.flatMap((id) => { const m = machineMap.get(id); return m ? [m] : []; });
    if (!accepted.length) {
      toast.warning('No eligible machines to open.');
      return;
    }
    const next = [...opened, ...accepted];
    setOpened(next);
    setPicked((previous) => previous.filter((id) => !accepted.some((m) => m.machineId === id)));
    setRestoreIds([]);
    updateWorkspaceUrl(next.map((m) => m.machineId));
    if (!focused) setFocused(accepted[0]?.machineId ?? null);
  };

  const requestOpen = (ids: string[]) => {
    const candidates = [...new Set(ids)].filter(readyToOpen);
    const accepted = candidates;
    if (!accepted.length) { toast.warning('No eligible machines to open.'); return; }
    setPicker(false);
    if (accepted.length === 1) openNow(accepted);
    else setPending({ kind: 'open', targets: accepted.map(toTarget) });
  };

  const closeNow = (ids: string[]) => {
    const closing = new Set(ids);
    if (broadcastRef.current?.ids.some((id) => closing.has(id))) disarm();
    const next = opened.filter((m) => !closing.has(m.machineId));
    ids.forEach((id) => { handles.current.delete(id); });
    statusRef.current = Object.fromEntries(Object.entries(statusRef.current).filter(([id]) => !closing.has(id)));
    setStatuses(statusRef.current);
    setOpened(next);
    setSelected((previous) => previous.filter((id) => !closing.has(id)));
    if (focused && closing.has(focused)) setFocused(next[0]?.machineId ?? null);
    if (maximized && closing.has(maximized)) setMaximized(null);
    updateWorkspaceUrl(next.map((m) => m.machineId));
  };

  const paneAction = (id: string, action: 'reconnect' | 'disconnect' | 'clear') => {
    const handle = handles.current.get(id);
    if (!handle) return;
    if (action !== 'clear') onStatus(id, action === 'reconnect' ? 'connecting' : 'disconnected');
    handle[action]();
  };

  const requestPaneAction = (action: 'reconnect' | 'disconnect') => {
    if (!scopedPaneIds.length) return;
    if (scopedPaneIds.length === 1) paneAction(scopedPaneIds[0], action);
    else setPending({ kind: action, targets: scopedPaneIds.map(toTarget) });
  };

  const captureVersions = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, versions.current[id]]));
  const validSession = (id: string, snapshot?: Record<string, number>) =>
    statusRef.current[id] === 'connected' && !!handles.current.get(id) &&
    (!snapshot || snapshot[id] === versions.current[id]);

  const sendNow = (ids: string[], text: string, snapshot?: Record<string, number>) => {
    const results = ids.map(id => ({ ...toTarget(id), queued: !!(validSession(id, snapshot) && handles.current.get(id)?.sendText(text)) }));
    setReceipt(results);
    const sent = results.filter(r => r.queued);
    if (sent.length === ids.length) toast.success(`Input queued to ${sent.length} terminal(s).`);
    else toast.warning(`Input queued to ${sent.length} of ${ids.length}; others were not sent. No automatic retry.`);
  };

  const requestSend = (text: string, forceConfirm = false, title?: string, preview?: string) => {
    if (!text || text.length > MAX_INPUT_CHARS) { toast.error('Input exceeds the terminal message limit.'); return; }
    // Avoid interacting with a different session than the visible target.
    const ids = targetIds.filter((id) => validSession(id));
    if (!ids.length) { toast.error('No connected target terminals.'); return; }
    const sessionVersions = captureVersions(ids);
    if (ids.length === 1 && !forceConfirm) sendNow(ids, text, sessionVersions);
    else setPending({ kind: 'send', targets: ids.map(toTarget), text, sessionVersions, title, preview });
  };

  const runLibraryItem = (item: LibraryItem, step?: number) => {
    try {
      let text: string;
      let preview: string;
      if (item.kind === 'shortcut') { text = shortcutSequence(item.content); preview = item.content; }
      else if (item.kind === 'software') {
        preview = recipeSource(item, step);
        text = recipeInput(preview);
      } else {
        preview = item.content;
        if (new TextEncoder().encode(item.content).length > 3500) throw new Error('Command exceeds the safe live-shell paste limit. Use a software recipe split into steps.');
        text = normalizeCommand(item.content);
      }
      setLibraryKind(null);
      requestSend(text, true, item.name + ' · v' + item.version + (step !== undefined ? ' · ' + item.steps[step].title : ''), preview);
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Cannot run item'); }
  };

  const requestBroadcast = () => {
    if (broadcastRef.current) { disarm(); return; }
    const ids = targetIds.filter((id) => validSession(id));
    if (ids.length < 2) { toast.warning('Choose at least two connected targets.'); return; }
    setPending({ kind: 'broadcast', targets: ids.map(toTarget), sessionVersions: captureVersions(ids) });
  };

  const confirm = () => {
    const action = pending;
    setPending(null);
    if (!action) return;
    const ids = action.targets.map((t) => t.id);
    if (action.kind === 'open') openNow(ids);
    else if (action.kind === 'close') closeNow(ids);
    else if (action.kind === 'disconnect' || action.kind === 'reconnect') {
      disarm();
      ids.forEach((id) => paneAction(id, action.kind as 'disconnect' | 'reconnect'));
    }
    else if (action.kind === 'send' && action.text) {
      sendNow(ids, action.text, action.sessionVersions);
    } else if (action.kind === 'broadcast') {
      if (ids.length < 2 || ids.some((id) => !validSession(id, action.sessionVersions))) {
        toast.warning('Target sessions changed. Choose targets again.');
        return;
      }
      const next = { ids, sessionVersions: captureVersions(ids) };
      broadcastRef.current = next;
      setBroadcast(next);
    }
  };

  const columnCount = columns || Math.min(3, Math.max(opened.length, 1));
  const gridColumns = `repeat(auto-fit, minmax(min(100%, max(320px, calc((100% - ${(columnCount - 1) * 8}px) / ${columnCount}))), 1fr))`;

  return (
    <div className="min-w-0 space-y-2">
      {
        !focusMode && 
        <AppPageHeader 
          title="SSH Workspace" 
          // breadcrumb="Instabox / SSH" 
          icon={<TerminalIcon className="size-5" />}
          className="mb-0 pb-1"
          metadata={<div className="flex flex-wrap gap-2">
            <span className="rounded-md border px-2 py-1 text-xs">{machines.length} machines</span>
            <span className="rounded-md border px-2 py-1 text-xs">{opened.length} terminals</span>
            <span className="rounded-md border px-2 py-1 text-xs text-emerald-600 dark:text-emerald-400">{connectedCount} terminal{connectedCount === 1 ? '' : 's'} open</span>
            {queuedCount > 0 && <span className="rounded-md border px-2 py-1 text-xs text-sky-600 dark:text-sky-400">{queuedCount} queued</span>}
            {connectingCount > 0 && <span className="rounded-md border px-2 py-1 text-xs text-amber-600 dark:text-amber-400">{connectingCount} connecting</span>}
            {waitingOutputCount > 0 && <span className="rounded-md border px-2 py-1 text-xs text-amber-600 dark:text-amber-400">{waitingOutputCount} waiting for output</span>}
            {failedIds.length > 0 && <span className="rounded-md border px-2 py-1 text-xs text-red-600 dark:text-red-400">{failedIds.length} failed</span>}
          </div>}
          actions={<>
            <Button size="sm" variant="outline" disabled={machinesQuery.isFetching} onClick={() => { void machinesQuery.refetch(); void organizationsQuery.refetch(); }}>
              <RefreshCw className={`size-3.5 ${machinesQuery.isFetching ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button size="sm" variant={picker ? 'secondary' : 'default'} aria-expanded={picker} onClick={() => setPicker((v) => !v)}><Plus className="size-4" /> Machines</Button>
            {failedIds.length > 0 && <Button size="sm" variant="outline" onClick={() => setPending({ kind: 'reconnect', targets: failedIds.map(toTarget) })}><RefreshCw className="size-3.5 text-amber-600 dark:text-amber-400" /> Retry failed ({failedIds.length})</Button>}
            <Button size="sm" variant="outline" disabled={!opened.length} onClick={() => setPending({ kind: 'close', targets: openIds.map(toTarget) })}><X className="size-3.5" /> Close all</Button>
          </>}
        />}
      {machinesQuery.isError && <div role="alert" className="rounded-md border border-destructive/30 p-3 text-sm text-destructive flex items-center justify-between gap-2">Could not refresh machines. Existing sessions are unchanged.<Button size="sm" variant="outline" onClick={() => void machinesQuery.refetch()}>Retry</Button></div>}
      {!!restoreIds.length && <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/40 p-3 text-xs">
        <span>Saved workspace: {restoreIds.length} machine(s). Restore opens eligible live sessions.</span>
        <div className="flex gap-1.5"><Button size="sm" disabled={machinesQuery.isLoading} onClick={() => requestOpen(restoreIds)}>Restore workspace</Button><Button size="sm" variant="ghost" onClick={() => { setRestoreIds([]); updateWorkspaceUrl(openIds); }}>Dismiss</Button></div>
      </div>}

      <main className="min-w-0 space-y-2">
        <div className={focusMode ? "hidden" : undefined}><CommandBar scope={scope} onScope={setScope} targetCount={targetIds.length} broadcastCount={broadcast?.ids.length ?? 0} onBroadcast={requestBroadcast} onSend={requestSend}
          items={library.items} libraryLoading={library.loading} libraryError={library.error} onLibrary={setLibraryKind} onRun={runLibraryItem} /></div>
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border bg-card p-1.5 text-xs">
          <Button size="sm" variant="ghost" onClick={() => setFocusMode(v => !v)}>{focusMode ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}{focusMode ? 'Exit focus mode' : 'Focus mode'}</Button>
          {focusMode && <Button size="sm" variant="outline" onClick={() => setPicker(true)}><Plus className="size-3.5" /> Machines</Button>}
          {focusMode && broadcast && <Button size="sm" variant="destructive" onClick={disarm}>Stop broadcast</Button>}
          <Button size="sm" variant="ghost" disabled={!receipt.length} onClick={() => setShowReceipt(true)}><ClipboardList className="size-3.5" /> Last dispatch</Button>
          <div className="flex items-center gap-1"><Columns3 className="size-4 text-muted-foreground" />
            <select aria-label="Terminal grid columns" value={columns} onChange={(e) => setColumns(Number(e.target.value))} className="h-7 rounded border bg-background px-1.5 text-xs">
              <option value={0}>Auto</option>{[1, 2, 3, 4].map((c) => <option key={c} value={c}>{c} col</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1">
            <Button size="icon-sm" variant="ghost" title="Decrease font" aria-label="Decrease font" disabled={font <= 9} onClick={() => setFont((n) => n - 1)}><ZoomOut className="size-4" /></Button>
            <span className="w-8 text-center tabular-nums">{font}px</span>
            <Button size="icon-sm" variant="ghost" title="Increase font" aria-label="Increase font" disabled={font >= 24} onClick={() => setFont((n) => n + 1)}><ZoomIn className="size-4" /></Button>
          </div>
          <div className="flex items-center gap-1"><ArrowUpDown className="size-4 text-sky-600 dark:text-sky-400" /><select aria-label="Terminal pane height" value={paneHeight} onChange={(e) => setPaneHeight(Number(e.target.value))} className="h-7 rounded border bg-background px-1.5 text-xs">
            <option value={300}>Compact</option><option value={400}>Normal</option><option value={560}>Tall</option><option value={720}>Extra tall</option><option value={0}>Fit viewport</option>
          </select></div>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="ghost" disabled={!openIds.length || !!broadcast} onClick={() => { setSelected(openIds); setScope('selected'); }}><CheckSquare className="size-3.5" /> Select all panes</Button>
            <Button size="sm" variant="ghost" disabled={!selected.length || !!broadcast} onClick={() => setSelected([])}><Minus className="size-3.5" /> Deselect ({selected.length})</Button>
            <Button size="sm" variant="outline" disabled={!scopedPaneIds.length} onClick={() => requestPaneAction('reconnect')}><RefreshCw className="size-3.5" /> Reconnect targets</Button>
            <Button size="sm" variant="outline" disabled={!scopedPaneIds.length} onClick={() => requestPaneAction('disconnect')}><Unplug className="size-3.5" /> Disconnect targets</Button>
          </div>
        </div>
        {!opened.length ? <div className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center">
          <div className="rounded-xl bg-muted p-3"><Server className="size-7 text-muted-foreground" /></div>
          <p className="text-sm font-medium">{machinesQuery.isLoading ? 'Loading machines…' : 'No terminals open'}</p>
          <p className="text-xs text-muted-foreground">Choose ready machines to open interactive SSH sessions.</p>
          {!picker && <Button size="sm" onClick={() => setPicker(true)}><Plus className="size-4" /> Add machines</Button>}
        </div> : <div className="grid min-w-0 gap-2" style={{ gridTemplateColumns: gridColumns }}>
          {opened.map((snapshot) => {
            const id = snapshot.machineId;
            return <TerminalPane key={id} machine={machineMap.get(id) || snapshot} fontSize={font} height={paneHeight || Math.max(300, Math.min(1000, viewportHeight - (focusMode ? 140 : 310)))}
              selected={selected.includes(id)} focused={focused === id} maximized={maximized === id} hidden={!!maximized && maximized !== id}
              onSelect={() => { if (broadcastRef.current) disarm(); setSelected((previous) => previous.includes(id) ? previous.filter((x) => x !== id) : [...previous, id]); }}
              onFocus={() => setFocused(id)} onMaximize={() => setMaximized((previous) => previous === id ? null : id)}
              onClose={() => closeNow([id])} register={register} onStatus={onStatus} onTyping={onTyping} action={paneAction} />;
          })}
        </div>}
      </main>
      <Dialog open={picker} onOpenChange={setPicker}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="text-sky-700 dark:text-sky-300">Machine inventory</DialogTitle><DialogDescription>Filter and select machines to open SSH sessions.</DialogDescription></DialogHeader>
          <MachinePicker machines={machines} organizations={organizations} openIds={openIds} pickedIds={picked} onPicked={setPicked} onOpen={requestOpen} />
        </DialogContent>
      </Dialog>
      {libraryKind && <LibraryDialog key={libraryKind} kind={libraryKind} items={library.items} busy={library.busy} loading={library.loading} error={library.error} targetCount={targetIds.length}
        onClose={() => setLibraryKind(null)} onReload={() => void library.reload()} onSave={library.save} onDelete={library.remove} onRun={runLibraryItem} />}
      <Dialog open={showReceipt} onOpenChange={setShowReceipt}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Last input dispatch</DialogTitle><DialogDescription>WebSocket queue results, not remote execution or installation success.</DialogDescription></DialogHeader>
          <div className="divide-y rounded border">{receipt.map(r => <div key={r.id} className="flex justify-between p-2 text-xs"><span className="truncate">{r.name}</span><span className={r.queued ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>{r.queued ? 'Queued' : 'Not sent'}</span></div>)}</div>
        </DialogContent>
      </Dialog>
      <ActionConfirmDialog action={pending} onCancel={() => setPending(null)} onConfirm={confirm} />
    </div>
  );
}
