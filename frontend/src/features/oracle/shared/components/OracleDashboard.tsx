import type { ReactNode } from 'react';
import { Activity, AlertTriangle, CalendarDays, Cloud, Cpu, Database, Fingerprint, Globe2, HardDrive, KeyRound, Mail, MemoryStick, Network, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WorkspaceError } from '../../workspace/SshAccess';

export function DetailIcon({label}:{label:string}){
  const l=label.toLowerCase();
  const [Icon,color]:[LucideIcon,string]=/secret|key|fingerprint|authentication|credential|password/.test(l)?[KeyRound,'text-amber-600']:
    /time|date|created|updated|synced|registered/.test(l)?[CalendarDays,'text-cyan-600']:
    /email/.test(l)?[Mail,'text-indigo-500']:
    /user|owner/.test(l)?[UserRound,'text-violet-500']:
    /region|domain/.test(l)?[Globe2,'text-blue-500']:
    /subnet|network|address|ip|vcn|port/.test(l)?[Network,'text-teal-600']:
    /cpu|processor|shape/.test(l)?[Cpu,'text-indigo-500']:
    /memory|ram/.test(l)?[MemoryStick,'text-emerald-600']:
    /volume|disk|capacity|storage/.test(l)?[HardDrive,'text-violet-500']:
    /state|status|verified|security|encrypted/.test(l)?[ShieldCheck,'text-emerald-600']:
    /name|description/.test(l)?[Cloud,'text-sky-500']:
    /id|ocid/.test(l)?[Fingerprint,'text-slate-500']:[Database,'text-blue-500'];
  return <Icon className={`size-3.5 shrink-0 ${color}`} aria-hidden/>;
}
export function Stat({label,value,detail,icon:Icon=Activity,tone='sky'}:{label:string;value:ReactNode;detail?:ReactNode;icon?:LucideIcon;tone?:'sky'|'green'|'amber'|'violet'|'red'}){
  return <div className="oracle-stat rounded-lg border bg-card min-w-0"><span className={`oracle-stat-icon oracle-tone-${tone}`}><Icon className="size-4"/></span><div className="min-w-0 flex-1"><div className="text-xs text-muted-foreground">{label}</div><div className="break-words text-lg font-semibold leading-tight tabular-nums">{value}</div>{detail!=null&&<div className="text-xs text-muted-foreground">{detail}</div>}</div></div>;
}
export function Panel({title,action,children}:{title:string;action?:ReactNode;children:ReactNode}){
  return <section className="min-w-0 rounded-lg border bg-card"><header className="flex min-h-10 items-center justify-between gap-2 border-b px-3 py-2"><h3 className="text-sm font-semibold">{title}</h3>{action}</header><div className="space-y-3 p-3">{children}</div></section>;
}
export function Status({loading,error,refresh,empty}:{loading?:boolean;error?:string;refresh?:()=>void;empty?:boolean}){
  if(error)return <WorkspaceError message={error} retry={refresh}/>;
  if(loading)return <div role="status" className="rounded border border-dashed p-3 text-sm text-muted-foreground">Loading…</div>;
  if(empty)return <div className="rounded border border-dashed p-3 text-sm text-muted-foreground">No data returned for this selection.</div>;
  return null;
}
export function Progress({value,max=100}:{value:number;max?:number}){
  const percent=max>0?Math.max(0,Math.min(100,100*value/max)):0;
  return <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}><div className={`h-full rounded-full ${percent>=90?'bg-red-500':percent>=70?'bg-amber-500':'bg-emerald-500'}`} style={{width:percent+'%'}}/></div>;
}
export function Bars({rows,format=(v)=>v.toLocaleString(undefined,{maximumFractionDigits:2})}:{rows:{label:string;value:number}[];format?:(v:number)=>string}){
  if(!rows.length)return <Status empty/>;
  const scale=Math.max(...rows.map(v=>Math.abs(v.value)),0.000001);
  return <div className="space-y-2">{rows.map((row,i)=><div key={i} className="grid grid-cols-[minmax(90px,1fr)_2fr_minmax(60px,auto)] items-center gap-2 text-xs"><span title={row.label} className="truncate">{row.label}</span><div className="h-2.5 rounded bg-muted overflow-hidden"><div className={`h-full rounded ${row.value<0?'bg-emerald-500':'bg-blue-500'}`} style={{width:Math.abs(row.value)/scale*100+'%'}}/></div><span className="text-right tabular-nums">{format(row.value)}</span></div>)}</div>;
}
export function Trend({rows,format=(v)=>v.toFixed(1)}:{rows:{label:string;value:number}[];format?:(v:number)=>string}){
  const max=Math.max(...rows.map(x=>Math.abs(x.value)),0.000001);
  if(!rows.length)return <Status empty/>;
  return <div><div className="flex justify-between text-xs text-muted-foreground"><span>{format(max)}</span><span>Hover or focus bars for values</span></div><div className="flex h-36 items-end gap-[2px] border-b border-dashed py-1 overflow-hidden" role="group" aria-label="Metric trend">{rows.map((x,i)=><div key={i} tabIndex={0} aria-label={x.label+': '+format(x.value)} title={x.label+': '+format(x.value)} className="flex h-full min-w-0 flex-1 items-end outline-offset-1"><div className={`w-full rounded-t-sm ${x.value<0?'bg-emerald-500':'bg-sky-500/85'}`} style={{height:Math.max(x.value===0?0:1,Math.abs(x.value)/max*100)+'%'}}/></div>)}</div><div className="flex justify-between gap-2 text-xs text-muted-foreground"><span>0</span><span>{rows[0]?.label} — {rows[rows.length-1]?.label}</span></div>{rows.some(r=>r.value<0)&&<p className="text-xs text-muted-foreground">Green bars are negative adjustments (magnitude shown).</p>}</div>;
}
export function Warning({children}:{children:ReactNode}){
  return <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-2.5 text-xs"><AlertTriangle className="size-4 shrink-0 text-amber-600"/><div>{children}</div></div>;
}
export function Pager({page,next,onPage}:{page:string;next?:string|null;onPage:(page:string)=>void}){
  return <div className="flex items-center justify-end gap-2"><Button size="sm" variant="outline" disabled={!page} onClick={()=>onPage('')}>First page</Button><Button size="sm" variant="outline" disabled={!next} onClick={()=>next&&onPage(next)}>Next page</Button></div>;
}
export function prettyBytes(n:number){if(!Number.isFinite(n))return '—';const units=['B','KiB','MiB','GiB','TiB','PiB'];const i=Math.max(0,Math.min(units.length-1,Math.floor(Math.log(Math.max(1,Math.abs(n)))/Math.log(1024))));return (n/1024**i).toLocaleString(undefined,{maximumFractionDigits:1})+' '+units[i];}
