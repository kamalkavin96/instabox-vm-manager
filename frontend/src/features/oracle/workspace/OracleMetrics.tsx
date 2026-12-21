import { useState,useEffect,useRef } from 'react';
import { Activity,Cpu,MemoryStick,Clock,HardDrive,Network,RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { withQuery,vmPath } from './api';
import { useRequest } from './useRequest';
import SshAccess from './SshAccess';
import { Stat, Panel, Progress, Status, Trend, prettyBytes } from '../shared/components/OracleDashboard';

type Snapshot={uptime:string;memory:string;disks:string;cpu:string;network:string;load:string;uptimeSeconds:string};
type Metric={name:string;unit:string;series:{dimensions:Record<string,string>;points:{time:string;value:number}[]}[];fetchedAt:string};
const metrics=[['CpuUtilization','CPU utilization'],['MemoryUtilization','Memory utilization'],['LoadAverage','System load'],['DiskBytesRead','Disk read'],['DiskBytesWritten','Disk write'],['NetworksBytesIn','Network receive'],['NetworksBytesOut','Network transmit']];
export function CloudMetric({tenancyId,instanceId}:{tenancyId:string;instanceId:string}){
  const [metric,setMetric]=useState('CpuUtilization');const [hours,setHours]=useState('6');const [series,setSeries]=useState('0');
  const data=useRequest<Metric>(withQuery('/oracle/monitoring/'+encodeURIComponent(tenancyId)+'/instances/'+encodeURIComponent(instanceId),{metric,hours}));
  const active=data.data?.series[Number(series)]??data.data?.series[0];
  const rows=(active?.points??[]).filter(p=>Number.isFinite(p.value)).slice().sort((a,b)=>new Date(a.time).getTime()-new Date(b.time).getTime());
  const values=rows.map(r=>r.value);
  const fmt=(v:number)=>data.data?.unit==='bytes'?prettyBytes(v):v.toFixed(1)+(data.data?.unit==='%'?'%':'');
  return <Panel title="OCI Monitoring · historical metrics" action={<Button size="sm" variant="outline" disabled={data.loading} onClick={data.refresh}><RefreshCw className="size-4"/>Refresh</Button>}>
    <div className="flex flex-wrap items-center gap-2"><select aria-label="Metric" className="oracle-select max-w-xs" value={metric} onChange={e=>{setMetric(e.target.value);setSeries('0');}}>{metrics.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select><select aria-label="Time range" className="oracle-select max-w-32" value={hours} onChange={e=>setHours(e.target.value)}><option value="1">1 hour</option><option value="6">6 hours</option><option value="24">24 hours</option><option value="168">7 days</option></select>{(data.data?.series.length??0)>1&&<select className="oracle-select max-w-xs" aria-label="Metric stream" value={series} onChange={e=>setSeries(e.target.value)}>{data.data?.series.map((s,i)=><option key={i} value={String(i)}>{s.dimensions.resourceDisplayName??'Stream'} {i+1}</option>)}</select>}</div>
    <Status loading={data.loading} error={data.error} refresh={data.refresh} empty={!rows.length}/>
    {!!rows.length&&<><div className="grid gap-2 sm:grid-cols-3"><Stat label="Latest sample" value={fmt(values[values.length-1]!)}/><Stat label="Average" value={fmt(values.reduce((a,b)=>a+b,0)/values.length)} tone="green"/><Stat label="Peak" value={fmt(Math.max(...values))} tone="amber"/></div><Trend rows={rows.map(r=>({label:new Date(r.time).toLocaleString(),value:r.value}))} format={fmt}/><p className="text-xs text-muted-foreground">{rows.length} points · {data.data?.unit==='bytes'?'Sum of bytes per interval':'Mean per interval'} · Missing points are not interpreted as zero. Fetched {data.data?.fetchedAt?new Date(data.data.fetchedAt).toLocaleString():'—'}</p></>}
    <p className="text-xs text-muted-foreground">Historical metrics require the OCI Compute Instance Monitoring plugin and IAM permission. They are independent of SSH guest data.</p>
  </Panel>;
}
function GuestMetrics({tenancyId,instanceId}:{tenancyId:string;instanceId:string}){
  const data=useRequest<Snapshot>(vmPath(tenancyId,instanceId)+'/metrics');
  const [auto,setAuto]=useState(false);
  const [history,setHistory]=useState<{label:string;value:number}[]>([]);
  const last=useRef<Snapshot|undefined>(undefined);
  const lines=(data.data?.memory??'').split('\n');
  const mem=lines.find(l=>l.startsWith('Mem:'))?.trim().split(/\s+/);
  const total=Number(mem?.[1]),available=Number(mem?.[6]);
  const used=Number.isFinite(total)&&total>0&&Number.isFinite(available)?Math.max(0,Math.min(total,total-available)):null;
  const cpuLines=(data.data?.cpu??'').trim().split('\n').map(l=>l.trim().split(/\s+/).slice(1,9).map(Number));
  let cpu:number|null=null;
  if(cpuLines.length===2&&cpuLines.every(l=>l.length>=4&&l.every(Number.isFinite))){
    const a=cpuLines[0]??[],b=cpuLines[1]??[];const delta=b.map((x,i)=>x-(a[i]??0));const all=delta.reduce((x,y)=>x+y,0);
    if(all>0)cpu=Math.max(0,Math.min(100,100*(all-(delta[3]??0)-(delta[4]??0))/all));
  }
  const disks=(data.data?.disks??'').split('\n').slice(1).flatMap(l=>{const m=l.trim().match(/^(\S+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)%\s+(.+)$/);return m?[{source:m[1],total:Number(m[2]),used:Number(m[3]),available:Number(m[4]),percent:Number(m[5]),mount:m[6]}]:[];});
  const network=(data.data?.network??'').split('\n').slice(2).flatMap(l=>{const [name,rest]=l.split(':');const p=rest?.trim().split(/\s+/);return p&&p.length>=9?[{name:name.trim(),rx:Number(p[0]),tx:Number(p[8])}]:[];});
  const uptime=Number(data.data?.uptimeSeconds?.split(' ')[0]);
  useEffect(()=>{if(!auto||data.loading)return;const timer=window.setTimeout(data.refresh,15000);return ()=>window.clearTimeout(timer);},[auto,data.loading,data.refresh]);
  useEffect(()=>{if(data.data&&last.current!==data.data){last.current=data.data;if(cpu!=null)setHistory(h=>[...h.slice(-29),{label:new Date().toLocaleTimeString(),value:cpu}]);}},[cpu,data.data]);
  return <div className="space-y-3"><div className="flex flex-wrap items-center gap-2"><h3 className="mr-auto text-sm font-semibold">Live Linux guest · SSH</h3><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/>Auto-refresh 15s</label><Button size="sm" variant="outline" disabled={data.loading} onClick={data.refresh}>Refresh now</Button></div><Status error={data.error} loading={data.loading} refresh={data.refresh}/>
    {data.data&&<><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4"><Stat icon={Cpu} label="CPU utilization" value={cpu==null?'—':cpu.toFixed(1)+'%'} detail="1-second guest sample"/><Stat icon={MemoryStick} tone="green" label="Memory used" value={used==null?'—':prettyBytes(used)} detail={used==null?'Unavailable':prettyBytes(total)+' total · '+(100*used/total).toFixed(1)+'%'}/><Stat icon={Clock} tone="violet" label="Uptime" value={Number.isFinite(uptime)?Math.floor(uptime/86400)+'d '+Math.floor(uptime%86400/3600)+'h':'—'}/><Stat icon={Activity} tone="amber" label="Load average (1m / 5m / 15m)" value={data.data.load?.trim().split(/\s+/).slice(0,3).join(' / ')||'—'}/></div>
    <div className="grid gap-3 xl:grid-cols-2"><Panel title="CPU sample history (this session)"><Trend rows={history} format={v=>v.toFixed(1)+'%'}/></Panel><Panel title="Physical memory">{used!=null?<><div className="flex justify-between text-xs"><span>Used {prettyBytes(used)}</span><span>Available {prettyBytes(available)}</span></div><Progress value={used} max={total}/></>:<Status empty/>}</Panel></div>
    <Panel title="Mounted filesystem utilization" action={<HardDrive className="size-4 text-violet-500"/>}><div className="overflow-auto"><table className="oracle-table"><thead><tr><th>Mount</th><th>Device</th><th>Capacity</th><th>Used</th><th>Available</th><th>Utilization</th></tr></thead><tbody>{disks.map((d,i)=><tr key={i}><td className="font-mono">{d.mount}</td><td>{d.source}</td><td>{prettyBytes(d.total)}</td><td>{prettyBytes(d.used)}</td><td>{prettyBytes(d.available)}</td><td className="min-w-24"><Progress value={d.percent}/><span className="text-xs">{d.percent}%</span></td></tr>)}</tbody></table></div></Panel>
    <Panel title="Network interface counters (since boot or interface reset)" action={<Network className="size-4 text-teal-600"/>}><div className="overflow-auto"><table className="oracle-table"><thead><tr><th>Interface</th><th>Received</th><th>Transmitted</th></tr></thead><tbody>{network.map(n=><tr key={n.name}><td>{n.name}</td><td>{prettyBytes(n.rx)}</td><td>{prettyBytes(n.tx)}</td></tr>)}</tbody></table></div></Panel></>}
  </div>;
}
export default function OracleMetrics(props:{tenancyId:string;instanceId:string}){return <div className="space-y-3"><CloudMetric {...props}/><SshAccess {...props}><GuestMetrics {...props}/></SshAccess></div>;}
