import { useState } from 'react';
import type { ReactNode } from 'react';
import { Copy, RefreshCw, Loader2, AlertCircle, ExternalLink, Trash2, KeyRound, Building2, FolderTree, Server, Database, Layers, Clock, Activity, Globe2, Settings2, Shield, Users, Tag, Network, Terminal, FileKey, Box, CheckCircle2, HardDrive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { useAppDispatch } from '@/store/hooks';
import { errorMessage, renderRequest, renderApi, useGetRenderSyncRunsQuery } from '../common/api';
import type { SyncRun, Kind } from '../common/types';
import { displayLabel, date } from '../common/types';

export const selectClass='h-9 rounded-md border border-input bg-background px-3 text-sm min-w-0';
export const panelClass='rounded-md border border-border bg-card p-3';
export function Status({value}:{value:string|null|undefined}){
  const s=(value||'UNKNOWN').toUpperCase();
  const positive=['SYNCED','SUCCESS','AVAILABLE','LIVE','ACTIVE','NOT_SUSPENDED','ACCEPTED','PROCESSED'].includes(s);
  const negative=['FAILED','UNAVAILABLE','ERROR','DELETION_REQUESTED'].includes(s);
  return <Badge variant="outline" className={positive?'border-emerald-500/30 text-emerald-600 dark:text-emerald-400':negative?'border-red-500/30 text-red-600 dark:text-red-400':'text-muted-foreground'}>{displayLabel(value)}</Badge>;
}
export function Loading(){return <div className="space-y-3" aria-busy="true"><Skeleton className="h-12 w-full"/><Skeleton className="h-48 w-full"/><Skeleton className="h-28 w-full"/></div>;}
export function Failure({error,retry}:{error:unknown;retry?:()=>void}){
  return <div role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive flex flex-wrap items-center gap-2"><AlertCircle size={17}/>{errorMessage(error)}{retry&&<Button size="sm" variant="outline" onClick={retry}>Retry</Button>}</div>;
}
export function Empty({children}:{children:ReactNode}){return <div className="border border-dashed rounded-lg py-12 text-center text-sm text-muted-foreground">{children}</div>;}
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="grid gap-1.5 text-sm font-medium">{label}{children}</label>;}
export function CopyText({value,hidden=false}:{value:string;hidden?:boolean}){
  return <div className="flex min-w-0 items-center gap-1"><span className="truncate font-mono text-xs" title={hidden?undefined:value}>{hidden?'••••••••••••':value}</span><Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" aria-label="Copy" onClick={()=>void navigator.clipboard.writeText(value).then(()=>toast.success('Copied')).catch(()=>toast.error('Clipboard unavailable; select the text and copy manually'))}><Copy size={14}/></Button></div>;
}
export function DashboardLink({url='https://dashboard.render.com/',label='Render Dashboard'}:{url?:string;label?:string}){
  let href:string;try{const parsed=new URL(url);if(parsed.protocol!=='https:')return null;href=parsed.href;}catch{return null;}
  return <Button variant="outline" size="sm" asChild><a href={href} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/>{label}</a></Button>;
}

const iconMap = {WORKSPACE:[Building2,'text-indigo-500 bg-indigo-500/10'],PROJECT:[FolderTree,'text-violet-500 bg-violet-500/10'],ENVIRONMENT:[Layers,'text-cyan-500 bg-cyan-500/10'],SERVICE:[Server,'text-blue-500 bg-blue-500/10'],POSTGRES:[Database,'text-sky-500 bg-sky-500/10'],KEY_VALUE:[Database,'text-rose-500 bg-rose-500/10'],ENV_GROUP:[FileKey,'text-amber-500 bg-amber-500/10'],REGISTRY:[Box,'text-violet-500 bg-violet-500/10'],WORKFLOW:[Activity,'text-teal-500 bg-teal-500/10'],WEBHOOK:[Network,'text-teal-500 bg-teal-500/10'],BLUEPRINT:[Layers,'text-indigo-500 bg-indigo-500/10'],DISK:[HardDrive,'text-muted-foreground bg-muted']} as const;
export function ResourceIcon({kind}:{kind:Kind}){const [Icon,color]=iconMap[kind]||iconMap.SERVICE;return <span className={'inline-flex items-center justify-center rounded-md p-2 shrink-0 '+color}><Icon size={17}/></span>;}
function labelIcon(label:string){const l=label.toLowerCase();if(/account|credential|key|secret/.test(l))return [KeyRound,'text-amber-500'] as const;if(/workspace/.test(l))return [Building2,'text-indigo-500'] as const;if(/project/.test(l))return [FolderTree,'text-violet-500'] as const;if(/database|postgres|key value/.test(l))return [Database,'text-sky-500'] as const;if(/service|runtime|deploy/.test(l))return [Server,'text-blue-500'] as const;if(/env/.test(l))return [Layers,'text-cyan-500'] as const;if(/time|created|updated|sync|history/.test(l))return [Clock,'text-indigo-500'] as const;if(/status|success|enabled/.test(l))return [CheckCircle2,'text-emerald-500'] as const;if(/failed|unavailable/.test(l))return [AlertCircle,'text-rose-500'] as const;if(/network|region|url|domain/.test(l))return [Globe2,'text-teal-500'] as const;if(/member|user/.test(l))return [Users,'text-violet-500'] as const;if(/log|command/.test(l))return [Terminal,'text-slate-500'] as const;if(/metric|cpu|memory|activity/.test(l))return [Activity,'text-cyan-500'] as const;if(/alias|name|id/.test(l))return [Tag,'text-indigo-500'] as const;if(/access|security/.test(l))return [Shield,'text-emerald-500'] as const;return [Settings2,'text-slate-500'] as const;}
export function LabelIcon({label,size=16}:{label:string;size?:number}){const [Icon,color]=labelIcon(label);return <Icon size={size} className={color+' shrink-0'}/>;}
export function DetailRow({label,children}:{label:string;children:ReactNode}){return <div className="grid grid-cols-[minmax(110px,40%)_minmax(0,1fr)] gap-3 items-center border-b border-border/60 px-3 py-2.5 last:border-0 text-sm"><span className="flex items-center gap-2 text-muted-foreground min-w-0"><LabelIcon label={label}/><span>{label}</span></span><div className="min-w-0 break-words font-medium">{children}</div></div>;}
export const tabListClass='h-10 min-w-max justify-start gap-1 rounded-none bg-transparent p-0';
export const tabClass='h-10 flex-none gap-2 rounded-none border-0 border-b-2 border-transparent px-3 text-xs font-medium shadow-none data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent';
export function Stat({label,value}:{label:string;value:ReactNode}){const [Icon,color]=labelIcon(label);return <div className="flex items-center gap-3 rounded-md border bg-card px-3 py-2.5"><span className="flex items-center justify-center bg-muted/50 rounded-md p-2"><Icon size={19} className={color}/></span><div className="min-w-0"><div className="text-xs font-medium text-muted-foreground">{label}</div><div className="text-lg leading-tight font-semibold tabular-nums truncate">{value}</div></div></div>;}
export function useRefreshRender(){const dispatch=useAppDispatch();return ()=>dispatch(renderApi.util.invalidateTags(['RenderInventory','RenderSync']));}
export function SyncButton({scope='ALL',id,label='Sync All'}:{scope?:string;id?:string;label?:string}){
  const [busy,setBusy]=useState(false);
  const refresh=useRefreshRender();
  const begin=async()=>{setBusy(true);try{const run=await renderRequest<SyncRun>('/sync','POST',{scope,targetId:id||null});toast.success('Synchronization queued: '+run.id.slice(0,8));refresh();}catch(e){toast.error(errorMessage(e));}finally{setBusy(false);}};
  return <Button variant="outline" size="sm" disabled={busy} onClick={()=>void begin()}>{busy?<Loader2 size={15} className="animate-spin"/>:<RefreshCw size={15}/>} {label}</Button>;
}
export function SyncMonitor(){
  const {data=[],refetch}=useGetRenderSyncRunsQuery(undefined,{pollingInterval:2500});
  const active=data.filter(r=>['QUEUED','RUNNING'].includes(r.status));const run=active.find(r=>r.status==='RUNNING')||active[0];
  if(!run)return null;
  return <div className="rounded-md border border-blue-500/30 bg-blue-500/5 p-3 text-sm flex flex-wrap gap-3 items-center"><Loader2 className="animate-spin text-blue-500" size={16}/><span>Synchronization {run.status.toLowerCase()} · {run.scope.toLowerCase()} · {run.created+run.updated+run.unchanged} processed · {run.failed} failed · {active.filter(r=>r.status==='QUEUED').length} queued</span><Button size="sm" variant="ghost" onClick={()=>void refetch()}>Refresh</Button></div>;
}
export function RunsTable({runs,targetId}:{runs:SyncRun[];targetId?:string}){
  const [clearing,setClearing]=useState(false);const refresh=useRefreshRender();
  const clear=async()=>{if(!window.confirm('Clear completed synchronization history? Active runs will be retained.'))return;setClearing(true);try{const result=await renderRequest<{deleted:number}>('/sync-runs'+(targetId?'?targetId='+encodeURIComponent(targetId):''),'DELETE');toast.success(result.deleted+' completed runs cleared');refresh();}catch(e){toast.error(errorMessage(e));}finally{setClearing(false);}};
  return <div className="space-y-2"><div className="flex justify-end"><Button size="sm" variant="outline" disabled={clearing||!runs.some(r=>r.completedAt)} onClick={()=>void clear()}><Trash2 size={14}/> Clear history</Button></div><div className="overflow-auto rounded-lg border"><table className="w-full text-sm"><thead className="bg-muted/50 text-left text-muted-foreground"><tr>{['Scope','Status','Created','Updated','Unchanged','Unavailable','Failed','Started','Completed'].map(x=><th className="px-3 py-2 font-medium" key={x}>{x}</th>)}</tr></thead><tbody>{runs.map(r=><tr key={r.id} className="border-t"><td className="px-3 py-3"><span>{r.scope}</span>{r.messages&&<details className="max-w-80 text-xs text-muted-foreground mt-1"><summary>Details</summary><pre className="whitespace-pre-wrap break-words">{r.messages}</pre></details>}</td><td className="px-3 py-3"><Status value={r.status}/></td>{[r.created,r.updated,r.unchanged,r.unavailable,r.failed].map((x,i)=><td key={i} className="px-3 py-3 tabular-nums">{x}</td>)}<td className="px-3 py-3 whitespace-nowrap">{date(r.startedAt)}</td><td className="px-3 py-3 whitespace-nowrap">{date(r.completedAt)}</td></tr>)}</tbody></table>{!runs.length&&<Empty>No synchronization runs yet.</Empty>}</div></div>;
}
