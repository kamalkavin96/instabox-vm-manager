import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Activity,AlertCircle,Building2,CheckCircle2,Cloud,Copy,ExternalLink,FolderTree,Globe,KeyRound,Loader2,RefreshCw,Rocket} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {useAppDispatch} from '@/store/hooks';
import {toast} from 'sonner';
import {errorText,request,useGetVercelRunsQuery,useGetVercelStateQuery,useGetVercelSummaryQuery,vercelApi} from '../api/vercelApi';
import {date,labels,type Kind,type SyncRun,type Summary} from '../api/types';

export const icons={TEAM:Building2,PROJECT:FolderTree,DEPLOYMENT:Rocket,DOMAIN:Globe,ENVIRONMENT:KeyRound};
export const colors={TEAM:'text-blue-500 bg-blue-500/10',PROJECT:'text-violet-500 bg-violet-500/10',DEPLOYMENT:'text-emerald-500 bg-emerald-500/10',DOMAIN:'text-cyan-500 bg-cyan-500/10',ENVIRONMENT:'text-amber-500 bg-amber-500/10'};
export function KindIcon({kind}:{kind:Kind}){const Icon=icons[kind];return <span className={'inline-flex shrink-0 rounded-md p-2 '+colors[kind]}><Icon className="size-4"/></span>;}
export function Loading(){return <div role="status" className="flex h-40 items-center justify-center gap-2 text-muted-foreground"><Loader2 className="size-5 animate-spin"/> Loading…</div>;}
export function ErrorPanel({error,retry}:{error:unknown;retry?:()=>void}){return <div role="alert" className="flex items-center gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm"><AlertCircle className="size-4 shrink-0 text-destructive"/><span className="flex-1">{errorText(error)}</span>{retry&&<Button size="sm" variant="outline" onClick={retry}>Retry</Button>}</div>;}
export function Empty({children}:{children:ReactNode}){return <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">{children}</div>;}
export function Status({value}:{value?:string}){
  const status=value||'UNKNOWN';
  const style=['SYNCED','READY','ACTIVE','SUCCEEDED','VERIFIED','CONFIGURED','AVAILABLE'].includes(status)?'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400':
    ['ERROR','FAILED','MISSING','INTERRUPTED','CANCELED'].includes(status)?'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400':
    ['RUNNING','QUEUED','PENDING','PARTIAL','PAUSED','UNVERIFIED','BUILDING','INITIALIZING'].includes(status)?'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400':'';
  return <Badge variant="outline" className={'gap-1 whitespace-nowrap text-[11px] '+style}><span className="size-1.5 rounded-full bg-current"/>{status.replaceAll('_',' ')}</Badge>;
}
export function CopyValue({value}:{value?:string}){
  if(!value)return <>—</>;
  return <span className="inline-flex max-w-full items-center gap-1"><span className="break-all font-mono text-xs">{value}</span><Button variant="ghost" size="icon" className="size-7 shrink-0" aria-label="Copy" onClick={()=>{void (async()=>{try{await navigator.clipboard.writeText(value);toast.success('Copied');}catch{toast.error('Clipboard unavailable; select and copy the text');}})();}}><Copy className="size-3.5"/></Button></span>;
}
export function Row({label,children}:{label:string;children:ReactNode}){return <div className="grid grid-cols-1 gap-1 border-b px-4 py-2.5 last:border-b-0 sm:grid-cols-[minmax(150px,1fr)_3fr] sm:gap-4"><span className="text-sm text-muted-foreground">{label}</span><div className="min-w-0 break-words text-sm">{children}</div></div>;}
export const tabList='flex h-auto min-h-10 w-full justify-start gap-1 overflow-x-auto rounded-md border bg-muted/40 p-1';
export const tabTrigger='min-w-max flex-1 gap-2 whitespace-nowrap px-3 py-2';
export function Dashboard(){return <Button variant="outline" size="sm" asChild><a href="https://vercel.com/dashboard" target="_blank" rel="noreferrer"><Cloud className="size-4"/> Dashboard <ExternalLink className="size-3"/></a></Button>;}
export function useRefresh(){const dispatch=useAppDispatch();return ()=>dispatch(vercelApi.util.invalidateTags(['VercelInventory','VercelSync']));}
export function SyncMonitor(){
  const {data:runs}=useGetVercelRunsQuery(undefined,{pollingInterval:2500});
  const dispatch=useAppDispatch();const prev=useRef<string|undefined>(undefined);const loaded=useRef(false);
  useEffect(()=>{
    const latest=runs?.find(r=>r.completedAt);
    if(!runs)return;
    if(latest&&prev.current!==latest.id){if(loaded.current)dispatch(vercelApi.util.invalidateTags(['VercelInventory','VercelSync']));prev.current=latest.id;}
    loaded.current=true;
  },[runs,dispatch]);
  // The first job can finish without an earlier completed ID.
  const running=runs?.find(r=>!r.completedAt);
  const previousRunning=useRef<string|undefined>(undefined);
  useEffect(()=>{if(previousRunning.current&&!running)dispatch(vercelApi.util.invalidateTags(['VercelInventory','VercelSync']));previousRunning.current=running?.id;},[running,dispatch]);
  return null;
}
export function SyncButton({path='/sync',label='Sync',targetId}:{path?:string;label?:string;targetId?:string}){
  const [pending,setPending]=useState(false);
  const {data:runs}=useGetVercelRunsQuery(undefined,{pollingInterval:2500});
  const {data:state}=useGetVercelStateQuery(undefined,{pollingInterval:2500});
  const run=runs?.find(r=>!r.completedAt);
  const active=run&&(run.targetId||undefined)===targetId;
  const refresh=useRefresh();
  const start=async()=>{setPending(true);try{await request<SyncRun>(path,'POST');refresh();toast.success('Sync queued');}catch(e){toast.error(errorText(e));}finally{setPending(false);}};
  return <Button size="sm" variant="outline" className="min-w-22 whitespace-nowrap tabular-nums" disabled={pending||!!run||!!state?.busy} onClick={()=>void start()}><RefreshCw className={'size-4 '+(pending||active?'animate-spin':'')}/>{active&&run?(run.total>1?run.completed+'/'+run.total:run.created+run.updated+' items'):label}</Button>;
}
export function SummaryCards({accountId,parentId,only}:{accountId?:string;parentId?:string;only?:Kind[]}){
  const {data,error}=useGetVercelSummaryQuery({accountId,parentId});
  const fields:Record<Kind,keyof Summary>={TEAM:'teams',PROJECT:'projects',DEPLOYMENT:'deployments',DOMAIN:'domains',ENVIRONMENT:'environment'};
  const list=only||Object.keys(fields) as Kind[];
  if(error)return <ErrorPanel error={error}/>;
  return <div className="grid grid-cols-2 gap-3 lg:flex">{list.map(kind=><div key={kind} className="flex min-w-0 flex-1 items-center gap-3 rounded-md border bg-card px-3 py-3"><KindIcon kind={kind}/><div className="min-w-0"><p className="truncate text-xs text-muted-foreground">{labels[kind]}</p><p className="text-xl font-semibold tabular-nums">{data?.[fields[kind]]??'—'}</p></div></div>)}</div>;
}
export function RunTable({runs}:{runs:SyncRun[]}){
  if(!runs.length)return <Empty>No synchronization history yet.</Empty>;
  return <div className="max-h-[60vh] overflow-auto rounded-md border"><table className="w-full text-left text-sm"><thead className="sticky top-0 bg-muted text-xs text-muted-foreground"><tr>{['Target','Status','Progress','Created','Updated','Missing','Failed','Started','Message'].map(s=><th key={s} className="whitespace-nowrap px-3 py-2">{s}</th>)}</tr></thead><tbody>{runs.map(r=><tr key={r.id} className="border-t"><td className="px-3 py-2 font-medium">{r.targetLabel}</td><td className="px-3 py-2"><Status value={r.status}/></td><td className="px-3 py-2 tabular-nums">{r.completed}/{r.total}</td>{[r.created,r.updated,r.missing,r.failed].map((v,i)=><td key={i} className="px-3 py-2 tabular-nums">{v}</td>)}<td className="whitespace-nowrap px-3 py-2 text-xs">{date(r.startedAt)}</td><td className="min-w-40 px-3 py-2 text-xs text-muted-foreground">{r.message||'—'}</td></tr>)}</tbody></table></div>;
}
export function SyncHistory({id}:{id?:string}){
  const {data,error,isLoading,refetch}=useGetVercelRunsQuery(id,{pollingInterval:2500});
  return isLoading?<Loading/>:error?<ErrorPanel error={error} retry={()=>void refetch()}/>:<RunTable runs={data||[]}/>;
}
export function SyncMeta({time,state}:{time?:string;state?:string}){return <div className="flex flex-col items-start gap-1 sm:items-end"><Status value={state}/><span className="text-xs text-muted-foreground">Last sync: {date(time)}</span></div>;}
export function SuccessNote({children}:{children:ReactNode}){return <div className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><CheckCircle2 className="size-4 text-emerald-500"/>{children}</div>;}
export {Activity};
