import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Scan, ShieldCheck, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useAppDispatch } from '@/store/hooks';
import { baseApi } from '@/store/api/baseApi';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { MachineParentLink } from '../../components/ParentReference';

import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useScanUnusedPortMutation, useRemoveUnusedPortMutation } from '../services/portCleanupApi';
import { createCleanupRows, selectable, preselect, selectedRows, groupByMachine, runCleanupPool } from '../utils/portCleanup.utils';
import type { MachinePort } from '../types/port.types';
import type { PortCleanupResult } from '../types/portCleanup.types';
import { getPortError } from '../utils/port.utils';
import { cn } from '@/lib/utils';

type Phase = 'idle' | 'scanning' | 'review' | 'confirm' | 'deleting' | 'done';
type Filter = 'candidates' | 'all';

function failure(outcome: 'ERROR' | 'UNKNOWN' | 'SKIPPED', message: string): PortCleanupResult {
  return {outcome, status: null, message, reviewToken: null};
}

function statusColor(outcome: PortCleanupResult['outcome']) {
  if (outcome === 'CANDIDATE') return 'bg-amber-500/10 text-amber-700 dark:text-amber-400';
  if (outcome === 'DELETED') return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
  if (outcome === 'ERROR' || outcome === 'UNKNOWN') return 'bg-red-500/10 text-red-600 dark:text-red-400';
  return 'bg-muted text-muted-foreground';
}

export default function UnusedPortCleanupDialog({ ports, onClose }: Readonly<{
  ports: MachinePort[]; onClose: () => void;
}>) {
  const [rows, setRows] = useState(() => createCleanupRows(ports));
  const [phase, setPhase] = useState<Phase>('idle');
  const [filter, setFilter] = useState<Filter>('candidates');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmText, setConfirmText] = useState('');
  const [scanOne] = useScanUnusedPortMutation();
  const [deleteOne] = useRemoveUnusedPortMutation();
  const dispatch = useAppDispatch();
  const mounted = useRef(true);
  const active = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const busy = phase === 'scanning' || phase === 'deleting';
  const candidates = rows.filter(selectable);
  const planned = selectedRows(rows, selected);
  const scanned = rows.filter(row => row.scan !== null).length;
  const removed = rows.filter(row => row.removal?.outcome === 'DELETED').length;
  const attempted = rows.filter(row => row.removal !== null).length;
  const notRemoved = rows.filter(row => row.removal !== null && row.removal.outcome !== 'DELETED').length;
  const uncertain = rows.filter(row => row.removal?.outcome === 'UNKNOWN').length;
  const shown = phase === 'idle' || phase === 'scanning' || filter === 'all' ? rows : rows.filter(selectable);

  async function scanAll() {
    if (active.current) return;
    active.current = true;
    const next = createCleanupRows(ports);
    setRows(next); setSelected(new Set()); setConfirmText(''); setPhase('scanning'); setFilter('candidates');
    const results = new Map<string, PortCleanupResult>();
    try {
      await runCleanupPool(next, 12, () => mounted.current, async row => {
        let result: PortCleanupResult;
        if (!row.port.machineId || !row.port.portId) result = failure('SKIPPED', 'Incomplete inventory identity.');
        else {
          try { result = await scanOne({ machineId: row.port.machineId, portId: row.port.portId }).unwrap(); }
          catch (e) { result = failure('ERROR', getPortError(e, 'Scan failed; retained.')); }
        }
        results.set(row.key, result);
        if (mounted.current) setRows(old => old.map(r => r.key === row.key ? {...r, scan: result} : r));
      });
      if (mounted.current) {
        const completed = next.map(row => ({...row, scan: results.get(row.key) ?? failure('ERROR', 'Not scanned.')}));
        setRows(completed); setSelected(preselect(completed)); setPhase('review');
      }
    } finally { active.current = false; }
  }

  async function removeAll() {
    if (active.current || phase !== 'confirm' || confirmText !== 'DELETE' || !planned.length) return;
    const targets = planned.slice();
    active.current = true; setPhase('deleting'); setFilter('candidates');
    let count = 0;
    let unknown = 0;
    try {
      // Parallel across VMs, strictly sequential within each VM. This avoids
      // competing for the same database lock and provider resource.
      await runCleanupPool(groupByMachine(targets), 8, () => mounted.current, async group => {
        for (const row of group) {
          if (!mounted.current) return;
          let result: PortCleanupResult;
          try {
            result = await deleteOne({ machineId: row.port.machineId, portId: row.port.portId!,
              reviewToken: row.scan!.reviewToken!, confirmed: true }).unwrap();
          } catch (e) {
            result = failure('UNKNOWN', getPortError(e, 'Request failed; verify provider state before retrying.'));
          }
          if (result.outcome === 'DELETED') count++;
          if (result.outcome === 'UNKNOWN') unknown++;
          if (mounted.current) setRows(old => old.map(r => r.key === row.key ? {...r, removal: result} : r));
        }
      });
      if (mounted.current) {
        setPhase('done');
        if (unknown) toast.warning(count + ' removed; ' + unknown + ' outcomes need verification.');
        else toast.success('Cleanup completed: ' + count + ' ports removed.');
      }
    } finally {
      active.current = false;
      // Refresh the existing shared ports query once, even after partial completion.
      dispatch(baseApi.util.invalidateTags([{ type: 'Port', id: 'LIST' }]));
    }
  }

  function toggle(key: string, checked: boolean) {
    setSelected(previous => { const next = new Set(previous); if (checked) next.add(key); else next.delete(key); return next; });
  }

  return <Dialog open onOpenChange={open => { if (!open && !active.current) onClose(); }}>
    <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto" showCloseButton={!busy}
      onEscapeKeyDown={event => { if (active.current) event.preventDefault(); }}
      onInteractOutside={event => { if (active.current) event.preventDefault(); }}>
      <DialogHeader className="pr-6">
        <DialogTitle className="flex items-center gap-2"><Scan className="size-5 text-violet-600 dark:text-violet-400"/> Clean unused ports</DialogTitle>
        <DialogDescription>Scan published ports across all VMs. Only the exact provider “Nothing is listening” HTTP 502 message for the matching port is eligible.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3 min-w-0">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            {label:'Inventory',value:rows.length,color:'text-foreground'},
            {label:'Scanned',value:scanned,color:'text-blue-600 dark:text-blue-400'},
            {label:phase==='done'?'Removed':'Candidates',value:phase==='done'?removed:candidates.length,color:phase==='done'?'text-emerald-600 dark:text-emerald-400':'text-amber-600 dark:text-amber-400'},
            {label:phase==='done'?'Not removed / uncertain':'Selected',value:phase==='done'?notRemoved:planned.length,color:'text-violet-600 dark:text-violet-400'},
          ].map(item => <div key={item.label} className="rounded-lg border bg-muted/20 p-2">
            <p className="text-xs text-muted-foreground">{item.label}</p><p className={cn('text-xl font-semibold tabular-nums',item.color)}>{item.value}</p>
          </div>)}
        </div>
        {busy && <div role="status" className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-4 animate-spin"/>
            {phase==='scanning'?'Scanning '+scanned+' / '+rows.length:'Rechecking and removing '+attempted+' / '+selected.size}
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all"
            style={{width: (phase==='scanning'?scanned/Math.max(1,rows.length):attempted/Math.max(1,selected.size))*100+'%'}}/></div>
        </div>}
        {(phase==='review'||phase==='confirm'||phase==='done') && <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1">
            <Button size="sm" variant={filter==='candidates'?'secondary':'outline'} onClick={()=>setFilter('candidates')}>Empty ports (502)</Button>
            <Button size="sm" variant={filter==='all'?'secondary':'outline'} onClick={()=>setFilter('all')}>All results</Button>
          </div>
          {phase==='review' && <div className="flex gap-1">
            <Button size="sm" variant="outline" onClick={()=>setSelected(preselect(rows))}>Select all eligible</Button>
            <Button size="sm" variant="outline" onClick={()=>setSelected(new Set())}>Clear selection</Button>
          </div>}
        </div>}
        <div className="max-h-[42vh] min-h-24 overflow-auto rounded-md border">
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="sticky top-0 z-10 border-b bg-muted"><tr>
              <th className="w-10 p-2"><Checkbox aria-label="Select all eligible ports"
                checked={candidates.length>0 && candidates.every(r=>selected.has(r.key))?true:planned.length>0?'indeterminate':false}
                disabled={phase!=='review'||!candidates.length}
                onCheckedChange={value=>setSelected(value===true?preselect(rows):new Set())}/></th>
              <th className="p-2 font-medium">Machine</th><th className="p-2 font-medium">Port</th><th className="p-2 font-medium">Result</th><th className="p-2 font-medium">Details</th>
            </tr></thead>
            <tbody>
              {shown.map(row => {
                const result = row.removal ?? row.scan;
                return <tr key={row.key} className="border-b last:border-0">
                  <td className="p-2"><Checkbox aria-label={'Select port '+row.port.portNumber+' on '+(row.port.machineName||row.port.machineId)}
                    checked={selected.has(row.key)} disabled={phase!=='review'||!selectable(row)} onCheckedChange={value=>toggle(row.key,value===true)}/></td>
                  <td className="p-2"><MachineParentLink name={row.port.machineName} id={row.port.machineId} disabled={busy || phase === 'confirm'} beforeNavigate={() => { onClose(); return true; }} /></td>
                  <td className="max-w-40 break-all p-2"><p className="font-mono font-semibold">{row.port.portNumber??'—'}</p><p className="text-muted-foreground">{row.port.portName||'Unnamed'}</p></td>
                  <td className="p-2 whitespace-nowrap">{result?<span className={cn('rounded px-2 py-1 font-medium',statusColor(result.outcome))}>
                    {result.status!==null?result.status+' · ':''}{result.outcome==='CANDIDATE'?'Empty':result.outcome==='DELETED'?'Removed':result.outcome.toLowerCase()}
                  </span>:<span className="text-muted-foreground">Pending</span>}</td>
                  <td className="max-w-xs break-words p-2 text-muted-foreground">{result?.message??'Not scanned'}</td>
                </tr>;
              })}
            </tbody>
          </table>
          {!shown.length && <p className="p-6 text-center text-xs text-muted-foreground">{phase==='idle'?'No inventory ports.':'No matching empty ports.'}</p>}
        </div>
        {phase==='confirm' && <div className="rounded-md border border-red-500/30 bg-red-500/5 p-3 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-red-700 dark:text-red-400"><AlertCircle className="size-4"/> Remove {planned.length} selected published ports?</div>
          <p className="text-xs text-muted-foreground">The backend checks every selected port again. Unpublishing removes its URL and may interrupt future access. Type DELETE to confirm.</p>
          <Input aria-label="Type DELETE to confirm" placeholder="DELETE" value={confirmText} onChange={e=>setConfirmText(e.target.value)}/>
        </div>}
        {phase==='done' && <div className="flex items-start gap-2 rounded-md border p-2 text-xs"><CheckCircle2 className="size-4 text-emerald-600 shrink-0"/>
          <div>{removed} removed; {notRemoved} not removed or uncertain. {uncertain>0?'Sync affected VMs to verify unknown outcomes before retrying.':'Port list refreshed.'}</div></div>}
        {phase!=='confirm'&&phase!=='done'&&<p className="flex gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="size-4 shrink-0 text-emerald-600"/>
          Private links, reserved ports, non-running VMs and uncertain responses are retained. No port is deleted during scanning.</p>}
      </div>
      <DialogFooter>
        <Button variant="outline" disabled={busy} onClick={phase==='confirm'?()=>{setPhase('review');setConfirmText('');}:onClose}>{phase==='confirm'?'Back':phase==='done'?'Close':'Cancel'}</Button>
        {(phase==='idle'||phase==='review'||phase==='done')&&<Button variant={phase==='review'?'outline':'default'} disabled={busy||!ports.length}
          onClick={()=>void scanAll()}><RefreshCw className="size-4"/>{phase==='idle'?'Scan ports':'Scan again'}</Button>}
        {phase==='review'&&<Button variant="destructive" disabled={!planned.length} onClick={()=>{setConfirmText('');setPhase('confirm');}}>
          <Trash2 className="size-4"/> Review removal ({planned.length})</Button>}
        {phase==='confirm'&&<Button variant="destructive" disabled={confirmText!=='DELETE'||!planned.length} onClick={()=>void removeAll()}>
          <Trash2 className="size-4"/> Confirm remove {planned.length}</Button>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
