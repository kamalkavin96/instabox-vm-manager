import {useState} from 'react';
import {Link} from 'react-router-dom';
import {ChevronLeft,ChevronRight,Search} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {useGetVercelAccountsQuery,useGetVercelResourcesQuery} from '../api/vercelApi';
import {date,resourcePath,singular,type Kind} from '../api/types';
import {CreateButton} from './Dialogs';
import ResourceActions from './ResourceActions';
import {Empty,ErrorPanel,KindIcon,Loading,Status,SyncButton} from './shared';

export default function InventoryTable({kind,accountId,parentId,allowCreate=true}:{kind:Kind;accountId?:string;parentId?:string;allowCreate?:boolean}){
  const [search,setSearch]=useState(''),[filter,setFilter]=useState(''),[page,setPage]=useState(0);
  const {data:accounts}=useGetVercelAccountsQuery(undefined,{skip:!!accountId||!!parentId});
  const {currentData,isLoading,isFetching,error,refetch}=useGetVercelResourcesQuery({kind,accountId:accountId||filter||undefined,parentId,search,page,size:25});
  const rows=currentData?.content||[],total=currentData?.total||0;
  const typeLabel=kind==='TEAM'?'Plan':kind==='PROJECT'?'Framework':kind==='DEPLOYMENT'?'Target':kind==='DOMAIN'?'Domain type':'Targets';
  const syncPath=parentId?(kind==='TEAM'?'/accounts/':'/resources/')+parentId+'/sync':accountId?'/accounts/'+accountId+'/sync':'/sync';
  return <div className="space-y-3"><div className="flex flex-wrap items-center gap-2"><div className="relative min-w-48 flex-1 md:max-w-xs"><Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground"/><Input className="pl-8" aria-label={'Search '+singular[kind]} placeholder={'Search '+singular[kind].toLowerCase()} value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/></div>
    {!accountId&&!parentId&&<select aria-label="Filter account" className="min-w-40 max-w-60 rounded-md border bg-background px-3 py-2 text-sm" value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}><option value="">All accounts</option>{(accounts||[]).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>}
    <div className="ml-auto flex flex-wrap gap-2"><SyncButton path={syncPath} targetId={parentId||accountId} label={parentId||accountId?'Sync scope':'Sync all'}/>{allowCreate&&<CreateButton kind={kind} accountId={accountId||filter||undefined} parentId={parentId}/>}</div>
  </div>
  {error?<ErrorPanel error={error} retry={()=>void refetch()}/>:isLoading||(!currentData&&isFetching)?<Loading/>:!rows.length?<Empty>{total?'No results on this page. Go to the previous page.':'No resources found. Sync or create a resource.'}</Empty>:<div className="max-h-[65vh] overflow-auto rounded-md border"><table className="w-full text-left text-sm"><thead className="sticky top-0 z-10 bg-muted text-xs font-medium text-muted-foreground"><tr>{['Name','Account','Parent',typeLabel,'Status','Region','Last sync','Actions'].map(s=><th key={s} className="whitespace-nowrap px-3 py-2.5">{s}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} className="border-t hover:bg-muted/30"><td className="max-w-80 px-3 py-2"><div className="flex items-center gap-2"><KindIcon kind={kind}/><div className="min-w-0"><Link title={r.name} className="block truncate font-semibold hover:underline" to={resourcePath(r)}>{r.name}</Link><p className="truncate font-mono text-[11px] text-muted-foreground">{r.remoteId}</p></div></div></td><td className="max-w-40 truncate px-3 py-2 text-xs">{r.accountName||'—'}</td><td className="max-w-40 truncate px-3 py-2 text-xs">{r.parentName||'—'}</td><td className="px-3 py-2 text-xs whitespace-nowrap">{kind==='DEPLOYMENT'||kind==='ENVIRONMENT'?r.target||'—':r.type||'—'}</td><td className="px-3 py-2"><Status value={r.syncStatus==='MISSING'?'MISSING':r.status}/></td><td className="px-3 py-2 text-xs whitespace-nowrap">{r.region||'—'}</td><td className="px-3 py-2 text-xs whitespace-nowrap">{date(r.syncedAt)}</td><td className="px-3 py-2"><ResourceActions resource={r}/></td></tr>)}</tbody></table></div>}
  <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>{total?Math.min(page*25+1,total):0}–{Math.min((page+1)*25,total)} of {total}{isFetching?' · Refreshing…':''}</span><div className="flex items-center gap-2"><Button variant="outline" size="icon" className="size-8" disabled={page===0} aria-label="Previous page" onClick={()=>setPage(p=>p-1)}><ChevronLeft className="size-4"/></Button><span>{page+1} / {Math.max(1,Math.ceil(total/25))}</span><Button variant="outline" size="icon" className="size-8" aria-label="Next page" disabled={(page+1)*25>=total} onClick={()=>setPage(p=>p+1)}><ChevronRight className="size-4"/></Button></div></div>
  </div>;
}
