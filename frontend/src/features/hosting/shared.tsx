import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Activity,ArrowLeft,Cloud,RefreshCw,Loader2,Box,Server,Layers,Globe,GitBranch,KeyRound,HardDrive,FolderTree,Building2,Webhook,Database} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {Skeleton} from '@/components/ui/skeleton';
import {toast} from 'sonner';
import {useAppDispatch} from '@/store/hooks';
import {hostingApi,request,message,useHostingRunsQuery} from './api';
import type {Provider,Run} from './types';
import {date} from './types';
export const control='h-8 min-w-0 rounded-md border border-input bg-background px-2 text-sm';
export const icons:Record<string,typeof Cloud>={account:KeyRound,scope:Building2,app:Box,branch:GitBranch,job:Activity,project:FolderTree,service:Server,deployment:Layers,'regional-deployment':Globe,instance:Server,domain:Globe,webhook:Webhook,secret:KeyRound,volume:HardDrive,snapshot:Database,'backend-environment':Database};
export function Status({value}:{value?:string|null}){
 const s=(value||'UNKNOWN').toUpperCase();const positive=['SYNCED','SUCCEEDED','HEALTHY','RUNNING','ACTIVE','READY','SUCCESS','AVAILABLE'].includes(s);const negative=/FAIL|ERROR|UNHEALTHY|DELETED/.test(s);
 return <Badge variant="outline" className={'whitespace-nowrap '+(positive?'border-emerald-500/30 text-emerald-600 dark:text-emerald-400':negative?'border-red-500/30 text-red-600 dark:text-red-400':'text-muted-foreground')}>{s.replaceAll('_',' ')}</Badge>;
}
export function Loading(){return <div aria-busy="true" className="space-y-2"><Skeleton className="h-20 w-full"/><Skeleton className="h-52 w-full"/></div>;}
export function Failure({error,retry}:{error:unknown;retry?:()=>void}){return <div role="alert" className="flex items-center gap-3 rounded-lg border border-destructive/30 p-4 text-sm text-destructive">{message(error)}{retry&&<Button size="sm" variant="outline" onClick={retry}>Retry</Button>}</div>;}
export function Empty({children}:{children:ReactNode}){return <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">{children}</div>;}
export function Header({title,subtitle,kind,status,synced,actions,back}:{title:string;subtitle?:string;kind?:string;status?:string|null;synced?:string|null;actions?:ReactNode;back?:()=>void}){
 const Icon=icons[kind||'account']||Cloud;
 return <header className="min-w-0 rounded-lg border bg-card">
  <div className="min-w-0 overflow-x-auto px-3 py-2"><div className="flex min-w-max items-center gap-3">
    {back&&<Button variant="ghost" size="icon" className="size-8 shrink-0" onClick={back} aria-label="Back"><ArrowLeft className="size-4"/></Button>}
    <div className="grid size-9 shrink-0 place-items-center rounded-md border bg-primary/5 text-primary"><Icon className="size-5"/></div>
    <div className="max-w-[30rem] min-w-0"><h1 className="truncate text-lg font-semibold" title={title}>{title}</h1>{subtitle&&<p className="truncate text-xs text-muted-foreground" title={subtitle}>{subtitle}</p>}</div>
    <div className="flex flex-col items-start gap-1">{status&&<Status value={status}/>} {synced!==undefined&&<span className="whitespace-nowrap text-xs text-muted-foreground">Last synced: {date(synced)}</span>}</div>
  </div></div>
  {actions&&<div className="min-w-0 overflow-x-auto border-t px-3 py-2"><div className="flex min-w-max items-center justify-end gap-2">{actions}</div></div>}
 </header>;
}
export function useRefresh(p:Provider){const dispatch=useAppDispatch();return (inventory=true)=>{dispatch(hostingApi.util.invalidateTags([{type:'HostingSync',id:p},...(inventory?[{type:'HostingInventory' as const,id:p}]:[])]));};}
export function SyncProvider({provider}:{provider:Provider}){
 const q=useHostingRunsQuery(provider,{pollingInterval:2500,skipPollingIfUnfocused:true});
 const dispatch=useAppDispatch();const seen=useRef<string|null>(null);
 useEffect(()=>{const done=q.data?.filter(r=>r.completedAt).map(r=>r.id+':'+r.completedAt).join('|')||'';if(seen.current!==null&&seen.current!==done)dispatch(hostingApi.util.invalidateTags([{type:'HostingInventory',id:provider}]));seen.current=done;},[provider,q.data,dispatch]);
 return null;
}
export function SyncButton({provider,accountId,scopeId}:{provider:Provider;accountId?:string;scopeId?:string}){
 const q=useHostingRunsQuery(provider);const refresh=useRefresh(provider);const [busy,setBusy]=useState(false);
 const active=q.data?.find(r=>!r.completedAt&&(!accountId||!r.accountId||r.accountId===accountId)&&(!scopeId||!r.scopeId||r.scopeId===scopeId));
 async function start(){setBusy(true);try{await request<Run>(provider,'/sync','POST',{accountId,scopeId});refresh(false);toast.success('Synchronization queued');}catch(e){toast.error(message(e));}finally{setBusy(false);}}
 return <Button size="sm" disabled={busy||!!active} onClick={()=>void start()} className="whitespace-nowrap">{busy||active?<Loader2 className="size-4 animate-spin"/>:<RefreshCw className="size-4"/>}{active?`${active.completed}/${active.total}`:accountId||scopeId?'Sync':'Sync all'}</Button>;
}
export function Runs({provider,accountId,scopeId}:{provider:Provider;accountId?:string;scopeId?:string}){
 const q=useHostingRunsQuery(provider,{pollingInterval:2500});const rows=(q.data??[]).filter(r=>(!accountId||r.accountId===accountId||!r.accountId)&&(!scopeId||r.scopeId===scopeId||!r.scopeId));
 return <>{q.isError&&<Failure error={q.error} retry={()=>void q.refetch()}/>}<div className="overflow-x-auto rounded-lg border"><table className="w-full whitespace-nowrap text-sm"><thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr>{['Status','Progress','Failed / partial','Started','Completed','Message'].map(s=><th className="px-3 py-2 font-medium" key={s}>{s}</th>)}</tr></thead><tbody>{rows.map(r=><tr className="border-t" key={r.id}><td className="p-2"><Status value={r.status}/></td><td className="p-2">{r.completed}/{r.total}</td><td className="p-2">{r.failed}</td><td className="p-2">{date(r.startedAt)}</td><td className="p-2">{date(r.completedAt)}</td><td className="p-2 max-w-96 truncate" title={r.message??''}>{r.message}</td></tr>)}</tbody></table></div>{!rows.length&&!q.isLoading&&<Empty>No sync activity yet.</Empty>}</>;
}
