import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Cpu, HardDrive, MemoryStick, Pause, Play, RefreshCw, Server, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MachineParentLink } from '../../../components/ParentReference';
import CompactText from '../../../components/CompactText';

import { Badge } from '@/components/ui/badge';
import { getDockerMetrics } from '../../services/dockerWorkspaceApi';
import type { DockerMetric } from '../../services/dockerWorkspaceApi';
import { getDockerError } from '../../utils/docker.utils';
import type { DockerContainer, DockerManagementTarget } from '../../types/docker.types';

type MachineSample = { at?: string; rows: DockerMetric[]; error?: string };
type History = { cpu: number[]; memory: number[] };
type Props = { containers: DockerContainer[]; fixedMachineId?: string; containerId?: string; allowedContainerKeys?: string[]; onAction?: (target: DockerManagementTarget) => void; beforeNavigate?: () => boolean };

function Spark({ points, memory = false }: { points: number[]; memory?: boolean }) {
  if (points.length < 2) return <span className="text-muted-foreground text-[10px]">Collecting…</span>;
  const limit = Math.max(100, ...points);
  const coordinates = points.map((value,index) => `${index * 84 / (points.length-1)},${24 - Math.min(limit,value) * 22 / limit}`).join(' ');
  return <svg viewBox="0 0 84 26" className={`h-7 w-24 shrink-0 ${memory ? 'text-violet-500' : 'text-sky-500'}`} role="img" aria-label={memory ? 'Memory usage trend' : 'CPU usage trend'}>
    <path d="M0 24H84" stroke="currentColor" opacity=".18" /><polyline points={coordinates} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>;
}
const pct = (value: number | null) => value === null ? '—' : value.toFixed(2) + '%';
function MetricChart({ points, value, memory = false }: { points: number[]; value: number | null; memory?: boolean }) {
  const max = Math.max(100, ...points);
  const coordinates = points.map((v,i) => `${10 + i * 280 / Math.max(1,points.length-1)},${100 - 90 * Math.min(max,v) / max}`).join(' ');
  return <div className="min-w-0 rounded-md border bg-card p-2">
    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
      <span>{memory ? 'Memory utilization' : 'CPU utilization'}</span><strong className="text-base tabular-nums text-foreground">{pct(value)}</strong>
    </div>
    <div className="relative mt-1 flex h-20 gap-2">
      <div className="flex shrink-0 flex-col justify-between py-1 text-[10px] text-muted-foreground"><span>{Math.ceil(max)}%</span><span>{Math.round(max/2)}%</span><span>0%</span></div>
      <svg viewBox="0 0 300 110" preserveAspectRatio="none" className={`h-full min-w-0 flex-1 ${memory?'text-violet-500':'text-sky-500'}`} role="img" aria-label={memory?'Memory utilization history':'CPU utilization history'}>
        {[10,55,100].map(y=><line key={y} x1="0" x2="300" y1={y} y2={y} stroke="currentColor" opacity=".15" strokeDasharray="3 3" />)}
        {points.length>1?<><polygon points={`10,100 ${coordinates} 290,100`} fill="currentColor" opacity=".12"/><polyline points={coordinates} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round"/></>:points.length===1?<circle cx="10" cy={100-90*Math.min(max,points[0])/max} r="3" fill="currentColor"/>:null}
      </svg>
    </div>
    <p className="text-[10px] text-muted-foreground">{points.length<2?'Collecting samples…':points.length+' recent samples · oldest to newest'}</p>
  </div>;
}


export default function DockerLiveDashboard({ containers, fixedMachineId, containerId, allowedContainerKeys, onAction, beforeNavigate }: Props) {
  const machinesKey = useMemo(() => (fixedMachineId ? [fixedMachineId] : [...new Set(containers.map(c => c.machineId).filter((id): id is string => Boolean(id)))].sort()).join('|'), [containers, fixedMachineId]);
  const [samples, setSamples] = useState<Record<string, MachineSample>>({});
  const [history, setHistory] = useState<Record<string, History>>({});
  const historyRef = useRef<Record<string, History>>({});
  const [paused, setPaused] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [interval, setIntervalSeconds] = useState(10);

  const [manualSample, setManualSample] = useState(false);

  useEffect(() => {
    if ((paused && !manualSample) || !machinesKey) { setBusy(false); return; }
    const ids = machinesKey.split('|');
    let disposed = false;
    let timer: number;
    const controller = new AbortController();
    const retryAfter: Record<string,number> = {};
    historyRef.current = Object.fromEntries(Object.entries(historyRef.current).filter(([key]) => ids.includes(key.split(':')[0])));
    setHistory(historyRef.current);
    // Keep only the current scope. Old samples are never displayed as fresh successes.
    setSamples(prev => Object.fromEntries(Object.entries(prev).filter(([id]) => ids.includes(id))));
    async function cycle() {
      if (disposed) return;
      if (document.visibilityState === 'hidden') {
        if (!paused) timer = window.setTimeout(cycle, 2000);
        else { setBusy(false); setManualSample(false); }
        return;
      }
      setBusy(true);
      const next: Record<string, MachineSample> = {};
      let cursor = 0;
      async function worker() {
        while (!disposed && cursor < ids.length) {
          const id = ids[cursor++];
          if ((retryAfter[id] ?? 0) > Date.now()) continue;
          try {
            const result = await getDockerMetrics(id, controller.signal);
            if (disposed) return;
            delete retryAfter[id];
            next[id] = { rows: result.samples, at: result.sampledAt };
            const updated = { ...historyRef.current };
            for (const s of result.samples) {
              const key = id + ':' + s.id;
              const old = updated[key] ?? { cpu: [], memory: [] };
              updated[key] = { cpu: s.cpuPercent === null ? old.cpu : [...old.cpu, s.cpuPercent].slice(-30),
                memory: s.memoryPercent === null ? old.memory : [...old.memory, s.memoryPercent].slice(-30) };
            }
            // Keep trends only for currently returned containers for this VM.
            for (const key of Object.keys(updated)) if (key.startsWith(id + ':') && !result.samples.some(s => id + ':' + s.id === key)) delete updated[key];
            historyRef.current = updated;
            setHistory(updated);
            setSamples(prev => ({ ...prev, [id]: next[id] }));
          } catch (e) {
            if (disposed) return;
            retryAfter[id] = Date.now() + 60_000;
            const message = getDockerError(e, 'Unable to sample this VM.');
            setSamples(prev => ({ ...prev, [id]: { ...prev[id], rows: prev[id]?.rows ?? [], error: message } }));
          }
        }
      }
      await Promise.all(Array.from({ length: Math.min(3, ids.length) }, () => worker()));
      if (!disposed) {
        setBusy(false);
        if (!paused) timer = window.setTimeout(cycle, interval * 1000);
        else setManualSample(false);
      }
    }
    void cycle();
    return () => { disposed = true; controller.abort(); window.clearTimeout(timer); };
  }, [machinesKey, paused, refresh, interval, manualSample]);

  const ids = machinesKey ? machinesKey.split('|') : [];
  const allowed = allowedContainerKeys ? new Set(allowedContainerKeys) : null;
  const rows = ids.flatMap(machine => (samples[machine]?.rows ?? []).filter(row => (!containerId || row.id === containerId) && (!allowed || allowed.has(machine+':'+row.id))).map(row => ({ machine, row, sample: samples[machine] })));
  const fresh = rows.filter(r => !r.sample?.error);
  const single = containerId ? rows[0] : undefined;
  const singleHistory = single ? history[single.machine+':'+single.row.id] : undefined;
  const cpuPeak = Math.max(0, ...fresh.map(r => r.row.cpuPercent ?? 0));
  const memPeak = Math.max(0, ...fresh.map(r => r.row.memoryPercent ?? 0));
  const failed = ids.filter(id => samples[id]?.error);
  const label = (machine: string) => containers.find(c => c.machineId === machine)?.machineName || machine;
  const cards = [
    { icon: Server, label: 'VMs reporting', value: ids.filter(id => samples[id]?.at && !samples[id]?.error).length + ' / ' + ids.length, color: 'text-emerald-500' },
    { icon: Activity, label: 'Containers sampled', value: fresh.length, color: 'text-primary' },
    { icon: Cpu, label: 'Peak CPU', value: fresh.some(r => r.row.cpuPercent !== null) ? pct(cpuPeak) : '—', color: 'text-sky-500' },
    { icon: MemoryStick, label: 'Peak memory', value: fresh.some(r => r.row.memoryPercent !== null) ? pct(memPeak) : '—', color: 'text-violet-500' },
  ];
  return <section className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden">
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      <Badge variant="outline" className="gap-1.5"><span className={`size-2 rounded-full ${paused ? 'bg-muted-foreground' : 'bg-emerald-500'}`} />{busy ? 'Sampling' : paused ? 'On demand' : 'Live polling'}</Badge>
      <label className="flex items-center gap-1.5 text-xs">Interval
        <select className="h-7 rounded-md border bg-background px-2" value={interval} onChange={e=>setIntervalSeconds(Number(e.target.value))}>
          <option value={5}>5s</option><option value={10}>10s</option><option value={30}>30s</option>
        </select>
      </label>
      <Button size="sm" className="h-7 px-2 text-xs" variant="outline" onClick={()=>{setManualSample(false);setPaused(v=>!v);}}>{paused ? <Play className="size-3.5" />:<Pause className="size-3.5" />}{paused?'Start live':'Stop live'}</Button>
      <Button size="sm" className="h-7 px-2 text-xs" variant="ghost" disabled={busy} onClick={()=>{if(paused)setManualSample(true);setRefresh(n=>n+1);}}><RefreshCw className="size-3.5" />Refresh</Button>
    </div>
    <div className="grid shrink-0 grid-cols-2 gap-1 lg:grid-cols-4">
      {cards.map(c=><div key={c.label} className="flex items-center gap-2 rounded-md border bg-card px-2 py-1.5">
        <c.icon className={`size-4 ${c.color}`} /><div className="flex min-w-0 flex-1 items-center justify-between gap-2"><span className="text-[11px] text-muted-foreground">{c.label}</span><strong className="text-sm tabular-nums">{c.value}</strong></div>
      </div>)}
    </div>
    {single && <div className="grid shrink-0 grid-cols-2 gap-2">
      <MetricChart points={singleHistory?.cpu ?? []} value={single.row.cpuPercent} />
      <MetricChart points={singleHistory?.memory ?? []} value={single.row.memoryPercent} memory />
    </div>}
    {!!failed.length && <div className="max-h-24 shrink-0 overflow-auto rounded-md border border-amber-500/40 bg-amber-500/5 p-2 text-xs text-muted-foreground">{failed.map(id=><p key={id}><strong>{label(id)}:</strong> {samples[id]?.error} {samples[id]?.at?'(last successful data retained)':''}</p>)}</div>}
    <div className="min-h-0 flex-1 overflow-auto rounded-md border">
      <table className="w-full whitespace-nowrap text-xs">
        <thead className="sticky top-0 z-10 bg-muted text-left"><tr>{['Container','VM','CPU','Memory','Memory usage / limit','Network RX / TX','Block read / write','PIDs','Sample',...(onAction?['Actions']:[])].map(h=><th key={h} className="px-2 py-1 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map(({machine,row,sample})=>{
          const trend=history[machine+':'+row.id];
          return <tr key={machine+':'+row.id} className="border-t hover:bg-muted/30">
            <td className="px-2 py-1 font-medium"><CompactText value={row.name} /><CompactText value={row.id.slice(0,12)} fullValue={row.id} className="font-mono text-[10px] text-muted-foreground" /></td>
            <td className="px-2"><MachineParentLink id={machine} name={containers.find(c => c.machineId === machine)?.machineName} beforeNavigate={beforeNavigate} /></td>
            <td className="px-2"><div className="flex items-center gap-2 tabular-nums">{pct(row.cpuPercent)}<Spark points={trend?.cpu??[]} /></div></td>
            <td className="px-2"><div className="flex items-center gap-2 tabular-nums">{pct(row.memoryPercent)}<Spark points={trend?.memory??[]} memory /></div></td>
            <td className="px-2">{row.memory}</td><td className="px-2">{row.networkIo}</td><td className="px-2"><HardDrive className="mr-1 inline size-3" />{row.blockIo}</td><td className="px-2">{row.pids}</td>
            <td className="px-2"><span className={sample.error?'text-amber-500':'text-muted-foreground'}>{sample.error?'Stale ':''}{sample.at?new Date(sample.at).toLocaleTimeString():'—'}</span></td>
            {onAction&&<td className="px-2"><Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={()=>onAction({kind:'containers',action:'workspace',machineId:machine,resourceId:row.id,machineName:label(machine),label:row.name})}>Details <ArrowUpRight className="size-3.5" /></Button></td>}
          </tr>;
        })}{rows.length===0&&<tr><td colSpan={onAction?10:9} className="py-10 text-center text-muted-foreground">{busy?'Collecting container statistics…':'Select Refresh for a snapshot or Start live for continuous sampling.'}</td></tr>}</tbody>
      </table>
    </div>
    <p className="shrink-0 text-xs text-muted-foreground">CPU can exceed 100% on multi-core VMs. Network and disk I/O are cumulative. Trends retain 30 samples locally. Live mode only: unavailable VMs retry after 60s.</p>
  </section>;
}
