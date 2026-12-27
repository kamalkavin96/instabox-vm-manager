import { useEffect,useMemo,useState } from 'react';
import { Activity, AppWindow, ArrowUpRight, CheckCircle2, Clock, LayoutGrid, List, Plus, RefreshCw, Search, Star, X, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGetToolAppsQuery,useGetToolAppsSummaryQuery,errorMessage } from '../api/toolsAppsApi';
import type { AppStatus,ToolApp } from '../api/types';
import AppEditor from '../components/AppEditor';
import { AppMenu,DeleteAppDialog,PinAction } from '../components/AppActions';
import { APP_STATUS,dateLabel,latency } from '../components/appPresentation';
import { AppIcon,AppLink,EmptyState,ExternalButton,HealthBadge,ProviderLabel,ShortUrl,detailsPath,providerOptions } from '../components/AppShared';

const selectClass='h-9 rounded-md border border-input bg-background px-2 text-xs focus-visible:ring-2 focus-visible:ring-ring';
const PAGE_SIZE=24;
type View='list'|'cards';
function getView():View{try{return localStorage.getItem('cloud-manager.tools.apps.view')==='cards'?'cards':'list';}catch{return 'list';}}
function SummaryTile({label,value,icon:Icon,selected,onClick,color}:{label:string;value:number|undefined;icon:typeof AppWindow;selected:boolean;onClick:()=>void;color:string}){
  return <button onClick={onClick} aria-pressed={selected} className={'flex min-w-0 items-center gap-3 rounded-lg border bg-card px-3 py-2.5 text-left transition-colors hover:bg-muted/30 '+(selected?'border-primary/50':'')}><span className={'grid size-9 shrink-0 place-items-center rounded-lg bg-muted '+color}><Icon size={18}/></span><div className="min-w-0 flex-1"><div className="text-xs text-muted-foreground truncate">{label}</div><div className="font-semibold text-xl tabular-nums">{value??'—'}</div></div></button>;
}
function Description({app}:{app:ToolApp}){
  return app.description?<p className="line-clamp-1 text-[11px] text-muted-foreground" title={app.description}>{app.description}</p>:null;
}
function Tags({app}:{app:ToolApp}){
  return <div className="flex flex-wrap gap-1">{app.category&&<span className="rounded border px-1.5 py-0.5 text-[10px] font-medium">{app.category}</span>}{app.tags.slice(0,3).map(t=><span key={t} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{t}</span>)}{app.tags.length>3&&<span className="text-[10px] text-muted-foreground" title={app.tags.join(', ')}>+{app.tags.length-3}</span>}</div>;
}
function CardApp({app,onEdit,onDelete}:{app:ToolApp;onEdit:()=>void;onDelete:()=>void}){
  return <article className="min-w-0 rounded-xl border bg-card p-3 shadow-sm hover:border-primary/30"><div className="flex gap-2"><AppIcon app={app}/><div className="min-w-0 flex-1"><AppLink app={app} className="block truncate text-sm"/><ShortUrl url={app.url}/></div><PinAction app={app}/><AppMenu app={app} onEdit={onEdit} onDelete={onDelete}/></div><div className="mt-2 space-y-2"><Description app={app}/><div className="flex flex-wrap items-center justify-between gap-2"><ProviderLabel id={app.providerId}/><HealthBadge status={app.status} stale={app.stale} running={app.probeRunning}/></div><Tags app={app}/>{(app.hostingResource||app.environment)&&<p className="text-xs text-muted-foreground truncate" title={[app.hostingResource,app.environment].filter(Boolean).join(' · ')}>{[app.hostingResource,app.environment].filter(Boolean).join(' · ')}</p>}<div className="flex items-center justify-between border-t pt-2 gap-2"><span className="text-[11px] text-muted-foreground">{app.lastCheckedAt?latency(app.lastLatencyMs)+' · '+dateLabel(app.lastCheckedAt):'No check recorded'}</span><div className="flex gap-1"><Button size="icon-sm" variant="ghost" asChild><Link title="Monitoring" aria-label={'Monitoring for '+app.name} to={detailsPath(app.id)+'?tab=monitoring'}><Activity size={15}/></Link></Button><ExternalButton url={app.url} compact label={'Open '+app.name}/></div></div></div></article>;
}
export default function MyAppsPage(){
  const [view,setView]=useState<View>(getView);
  const [search,setSearch]=useState('');
  const [provider,setProvider]=useState('');
  const [status,setStatus]=useState<AppStatus|''>('');
  const [pinned,setPinned]=useState(false);
  const [sort,setSort]=useState<'name'|'updated'>('name');
  const [page,setPage]=useState(0);
  const [editor,setEditor]=useState<{app?:ToolApp}|null>(null);
  const [deleting,setDeleting]=useState<ToolApp|null>(null);
  const [debounced,setDebounced]=useState('');
  useEffect(()=>{const timer=window.setTimeout(()=>setDebounced(search.trim()),250);return()=>window.clearTimeout(timer);},[search]);
  const args=useMemo(()=>({search:debounced||undefined,provider:provider||undefined,status:status||undefined,pinned,sort,page,size:PAGE_SIZE}),[debounced,provider,status,pinned,sort,page]);
  const result=useGetToolAppsQuery(args,{pollingInterval:30000,refetchOnMountOrArgChange:true});
  const summary=useGetToolAppsSummaryQuery(undefined,{pollingInterval:30000,refetchOnMountOrArgChange:true});
  const rows=result.currentData?.content??[];
  const total=result.currentData?.totalElements??0;
  const pageCount=Math.max(1,result.currentData?.totalPages??1);
  useEffect(()=>{if(result.currentData&&page>=pageCount)setPage(pageCount-1);},[result.currentData,page,pageCount]);
  function filterState(next:AppStatus|''){setStatus(next);setPinned(false);setPage(0);}
  function reset(){setSearch('');setDebounced('');setProvider('');setStatus('');setPinned(false);setSort('name');setPage(0);}
  function changeView(next:View){setView(next);try{localStorage.setItem('cloud-manager.tools.apps.view',next);}catch{/* browser storage unavailable */}}
  function refresh(){void result.refetch();void summary.refetch();}
  const s=summary.data;
  return <div className="space-y-4 min-w-0">
    <AppPageHeader title="My Apps" subtitle="Self-hosted applications, quick access and health monitoring" breadcrumb="Tools / My Apps" icon={<AppWindow size={22}/>} metadata={s&&<><span>{s.total} apps</span><span>{s.pinned} pinned</span></>} actions={<><Button size="sm" variant="outline" disabled={result.isFetching||summary.isFetching} onClick={refresh}><RefreshCw size={15} className={result.isFetching?'animate-spin':''}/>Refresh</Button><Button size="sm" onClick={()=>setEditor({})}><Plus size={15}/>Add app</Button></>}/>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
      <SummaryTile label="All apps" value={s?.total} icon={AppWindow} color="text-sky-500" selected={!pinned&&!status} onClick={()=>filterState('')}/>
      <SummaryTile label="Pinned" value={s?.pinned} icon={Star} color="text-amber-500" selected={pinned} onClick={()=>{setPinned(v=>!v);setStatus('');setPage(0);}}/>
      <SummaryTile label="Healthy checks" value={s?.up} icon={CheckCircle2} color="text-emerald-500" selected={status==='UP'} onClick={()=>filterState(status==='UP'?'':'UP')}/>
      <SummaryTile label="Failed check" value={s?.down} icon={AlertCircle} color="text-red-500" selected={status==='DOWN'} onClick={()=>filterState(status==='DOWN'?'':'DOWN')}/>
      <SummaryTile label="Restricted / redirect" value={s?.degraded} icon={Activity} color="text-amber-500" selected={status==='DEGRADED'} onClick={()=>filterState(status==='DEGRADED'?'':'DEGRADED')}/>
      <SummaryTile label="Approval required" value={s?.blocked} icon={Clock} color="text-orange-500" selected={status==='BLOCKED'} onClick={()=>filterState(status==='BLOCKED'?'':'BLOCKED')}/>
    </div>
    {summary.isError&&<p role="status" className="text-xs text-muted-foreground">Summary is unavailable. The app inventory can still be used.</p>}
    <div className="rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5">
        <label className="relative min-w-[180px] flex-1"><Search size={15} className="absolute left-2.5 top-2.5 text-muted-foreground"/><Input className="h-9 pl-8" placeholder="Search name, URL, tags, hosting…" aria-label="Search apps" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/></label>
        <select aria-label="Filter provider" className={selectClass} value={provider} onChange={e=>{setProvider(e.target.value);setPage(0);}}><option value="">All providers</option>{providerOptions().map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select>
        <select aria-label="Filter health state" className={selectClass} value={status} onChange={e=>{setStatus(e.target.value as AppStatus|'');setPage(0);}}><option value="">All health states</option>{Object.entries(APP_STATUS).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}</select>
        <select aria-label="Sort apps" className={selectClass} value={sort} onChange={e=>{setSort(e.target.value as typeof sort);setPage(0);}}><option value="name">Pinned / name</option><option value="updated">Pinned / updated</option></select>
        <Button size="icon-sm" variant="ghost" onClick={reset} title="Reset filters" aria-label="Reset filters"><X size={15}/></Button>
        <div className="flex gap-0.5 rounded-md border p-0.5">
          <Button size="icon-sm" variant={view==='list'?'secondary':'ghost'} onClick={()=>changeView('list')} aria-label="List view" aria-pressed={view==='list'}><List size={15}/></Button><Button size="icon-sm" variant={view==='cards'?'secondary':'ghost'} onClick={()=>changeView('cards')} aria-label="Card view" aria-pressed={view==='cards'}><LayoutGrid size={15}/></Button>
        </div>
      </div>
      {result.isError?<div className="p-3"><EmptyState title="Could not load My Apps" description={errorMessage(result.error)} action={<Button size="sm" onClick={refresh}>Retry</Button>}/></div>:result.isFetching&&!result.currentData?<div role="status" className="p-8 text-center text-sm text-muted-foreground">Loading applications…</div>:!rows.length?<div className="p-3"><EmptyState title={s?.total===0?'Your app catalog is empty':'No matching applications'} description={s?.total===0?'Add any self-hosted web app, developer tool or service to get started.':'Try changing the provider, search or health filters.'} action={<Button size="sm" onClick={s?.total===0?()=>setEditor({}):reset}>{s?.total===0?<Plus size={15}/>:null}{s?.total===0?'Add app':'Clear filters'}</Button>}/></div>:view==='cards'?<div className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{rows.map(app=><CardApp key={app.id} app={app} onEdit={()=>setEditor({app})} onDelete={()=>setDeleting(app)}/>)}</div>:<div className="max-h-[min(68dvh,760px)] overflow-auto"><table className="w-full text-xs"><thead className="sticky top-0 z-10 bg-muted text-muted-foreground"><tr className="border-b">{['Application','Provider / hosting','Category / tags','Health','Last check','Actions'].map(h=><th key={h} className="whitespace-nowrap px-3 py-2.5 text-left font-medium">{h}</th>)}</tr></thead><tbody>
        {rows.map(app=><tr key={app.id} className="border-b last:border-0 hover:bg-muted/25"><td className="p-3 min-w-[190px] max-w-[300px]"><div className="flex items-start gap-2"><AppIcon app={app}/><div className="min-w-0 flex-1"><AppLink app={app} className="block truncate text-sm"/><ShortUrl url={app.url}/><Description app={app}/></div></div></td><td className="px-3 py-2 min-w-[135px] max-w-[220px]"><ProviderLabel id={app.providerId}/><p className="truncate text-[11px] text-muted-foreground" title={[app.hostingResource,app.region,app.environment].filter(Boolean).join(' · ')}>{[app.hostingResource,app.region,app.environment].filter(Boolean).join(' · ')||'—'}</p></td><td className="px-3 py-2 min-w-[110px]"><Tags app={app}/></td><td className="px-3 py-2"><HealthBadge status={app.status} stale={app.stale} running={app.probeRunning}/></td><td className="px-3 py-2 whitespace-nowrap"><div className="font-medium tabular-nums">{latency(app.lastLatencyMs)}</div><div className="text-[11px] text-muted-foreground">{dateLabel(app.lastCheckedAt)}</div></td><td className="px-3 py-2"><div className="flex items-center gap-0.5"><PinAction app={app}/><ExternalButton url={app.url} compact label={'Open '+app.name}/><Button size="icon-sm" variant="ghost" asChild><Link to={detailsPath(app.id)+'?tab=monitoring'} aria-label={'Monitoring for '+app.name} title="Monitoring"><Activity size={15}/></Link></Button><AppMenu app={app} onEdit={()=>setEditor({app})} onDelete={()=>setDeleting(app)}/></div></td></tr>)}
      </tbody></table></div>}
      <div className="flex flex-wrap justify-between items-center border-t gap-2 px-3 py-2 text-xs text-muted-foreground"><span>{total?result.currentData!.page*PAGE_SIZE+1:0}–{Math.min((result.currentData?.page??0)*PAGE_SIZE+rows.length,total)} of {total} apps {pinned?'· Pinned only':''}</span><div className="flex gap-2 items-center"><Button size="sm" variant="outline" disabled={page===0||result.isFetching} onClick={()=>setPage(p=>Math.max(0,p-1))}>Previous</Button><span>{page+1}/{pageCount}</span><Button size="sm" variant="outline" disabled={page+1>=pageCount||result.isFetching} onClick={()=>setPage(p=>p+1)}>Next</Button></div></div>
    </div>
    <div className="flex items-center gap-2 text-xs text-muted-foreground"><ArrowUpRight size={14}/>Application links open in a new tab. The health state represents the latest HTTP check, not provider runtime or continuous uptime.</div>
    {editor&&<AppEditor app={editor.app} onClose={()=>setEditor(null)} onSaved={()=>{setPage(0);}}/>}
    {deleting&&<DeleteAppDialog app={deleting} onClose={()=>setDeleting(null)} onDeleted={()=>setPage(0)}/>}
  </div>;
}
