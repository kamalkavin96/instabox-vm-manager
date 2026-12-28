import { useEffect,useMemo,useState } from 'react';
import { Activity, AppWindow, ArrowUpRight, CheckCircle2, Clock, LayoutGrid, List, Plus, RefreshCw, Search, Star, X, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGetToolAppsQuery,useGetToolAppsSummaryQuery,useGetToolAppsFiltersQuery,errorMessage } from '../api/toolsAppsApi';
import type { AppStatus,ToolApp,ListQuery } from '../api/types';
import AppEditor from '../components/AppEditor';
import AppFacetSelect from '../components/AppFacetSelect';
import { AppFilterPopup,FilterField,SearchPrecision,MetadataFilters,popupSelectClass } from '../components/AppFilterPopup';
import { myAppDefaults,countActive,commonQuery,optionalBoolean,binaryOptions,searchPlaceholder,type MyAppFilters,type ToggleFilter } from '../components/appCatalogFilters';
import { AppMenu,DeleteAppDialog,PinAction } from '../components/AppActions';
import { APP_STATUS,dateLabel,latency } from '../components/appPresentation';
import { AppIcon,AppLink,EmptyState,ExternalButton,HealthBadge,ProviderLabel,ShortUrl,detailsPath,providerTitle } from '../components/AppShared';

const PAGE_SIZE=24;
type View='list'|'cards';
function getView():View{try{return localStorage.getItem('cloud-manager.tools.apps.view')==='cards'?'cards':'list';}catch{return 'list';}}
function SummaryTile({label,value,icon:Icon,selected,onClick,color}:{label:string;value:number|undefined;icon:typeof AppWindow;selected:boolean;onClick:()=>void;color:string}){
  return <button onClick={onClick} aria-pressed={selected} className={'flex min-w-0 items-center gap-3 rounded-lg border bg-card px-3 py-2.5 text-left transition-colors hover:bg-muted/30 '+(selected?'border-primary/50':'')}><span className={'grid size-9 shrink-0 place-items-center rounded-lg bg-muted '+color}><Icon size={18}/></span><div className="min-w-0 flex-1"><div className="text-xs text-muted-foreground truncate">{label}</div><div className="font-semibold text-xl tabular-nums">{value??'—'}</div></div></button>;
}
function Description({app}:{app:ToolApp}){
  return app.description?<p className="line-clamp-1 text-[11px] text-muted-foreground" title={app.description}>{app.description}</p>:null;
}
type TagActions={onTag:(tag:string)=>void;onCategory:(category:string)=>void;selectedTag:string;selectedCategory:string};
function Tags({app,onTag,onCategory,selectedTag,selectedCategory}:TagActions&{app:ToolApp}){
  return <div className="flex min-w-0 flex-wrap gap-1">
    {app.category&&<button type="button" title={'Filter category: '+app.category} aria-pressed={app.category.toLowerCase()===selectedCategory} onClick={()=>onCategory(app.category.toLowerCase())}
      className={'max-w-full truncate rounded border px-1.5 py-0.5 text-[11px] font-medium hover:border-primary/50 '+(app.category.toLowerCase()===selectedCategory?'bg-primary/15 text-primary':'')}>{app.category}</button>}
    {app.tags.map(t=><button type="button" key={t} title={'Filter tag: '+t} aria-pressed={t.toLowerCase()===selectedTag} onClick={()=>onTag(t.toLowerCase())}
      className={'max-w-full truncate rounded px-1.5 py-0.5 text-[11px] hover:bg-primary/15 '+(t.toLowerCase()===selectedTag?'bg-primary/15 text-primary':'bg-muted text-muted-foreground')}>{t}</button>)}
  </div>;
}
function CardApp({app,onEdit,onDelete,...tagActions}:TagActions&{app:ToolApp;onEdit:()=>void;onDelete:()=>void}){
  return <article className="min-w-0 rounded-xl border bg-card p-3 shadow-sm hover:border-primary/30"><div className="flex gap-2"><AppIcon app={app}/><div className="min-w-0 flex-1"><AppLink app={app} className="block truncate text-sm"/><ShortUrl url={app.url}/></div><PinAction app={app}/><AppMenu app={app} onEdit={onEdit} onDelete={onDelete}/></div><div className="mt-2 space-y-2"><Description app={app}/><div className="flex flex-wrap items-center justify-between gap-2"><ProviderLabel id={app.providerId}/><HealthBadge status={app.status} stale={app.stale} running={app.probeRunning}/></div><Tags app={app} {...tagActions}/>{(app.hostingResource||app.environment)&&<p className="text-xs text-muted-foreground truncate" title={[app.hostingResource,app.environment].filter(Boolean).join(' · ')}>{[app.hostingResource,app.environment].filter(Boolean).join(' · ')}</p>}<div className="flex items-center justify-between border-t pt-2 gap-2"><span className="text-[11px] text-muted-foreground">{app.lastCheckedAt?latency(app.lastLatencyMs)+' · '+dateLabel(app.lastCheckedAt):'No check recorded'}</span><div className="flex gap-1"><Button size="icon-sm" variant="ghost" asChild><Link title="Monitoring" aria-label={'Monitoring for '+app.name} to={detailsPath(app.id)+'?tab=monitoring'}><Activity size={15}/></Link></Button><ExternalButton url={app.url} compact label={'Open '+app.name}/></div></div></div></article>;
}
export default function MyAppsPage(){
  const [view,setView]=useState<View>(getView);
  const [search,setSearch]=useState('');
  const [filters,setFilters]=useState<MyAppFilters>(myAppDefaults);
  const activeCount=countActive(filters,myAppDefaults());
  const {status,favorite,tag,category}=filters;
  const [page,setPage]=useState(0);
  const [editor,setEditor]=useState<{app?:ToolApp}|null>(null);
  const [deleting,setDeleting]=useState<ToolApp|null>(null);
  const [debounced,setDebounced]=useState('');
  useEffect(()=>{const timer=window.setTimeout(()=>setDebounced(search.trim()),250);return()=>window.clearTimeout(timer);},[search]);
  const args=useMemo<ListQuery>(()=>({
    search:debounced||undefined,...commonQuery(filters),
    provider:filters.provider||undefined,status:filters.status||undefined,environment:filters.environment||undefined,
    region:filters.region||undefined,account:filters.account||undefined,resource:filters.resource||undefined,
    monitor:optionalBoolean(filters.monitor),sort:filters.sort,page,size:PAGE_SIZE,
  }),[debounced,filters,page]);
  const result=useGetToolAppsQuery(args,{pollingInterval:30000,refetchOnMountOrArgChange:true});
  const summary=useGetToolAppsSummaryQuery(undefined,{pollingInterval:30000,refetchOnMountOrArgChange:true});
  const facets=useGetToolAppsFiltersQuery(undefined,{pollingInterval:30000,refetchOnMountOrArgChange:true});
  const rows=result.currentData?.content??[];
  const total=result.currentData?.totalElements??0;
  const pageCount=Math.max(1,result.currentData?.totalPages??1);
  useEffect(()=>{if(result.currentData&&page>=pageCount)setPage(pageCount-1);},[result.currentData,page,pageCount]);
  function filterState(next:AppStatus|''){setFilters(previous=>({...previous,status:next,favorite:''}));setPage(0);}
  function reset(){setSearch('');setDebounced('');setFilters(myAppDefaults());setPage(0);}
  function applyFilters(next:MyAppFilters){setFilters(next);setDebounced(search.trim());setPage(0);}
  function changeView(next:View){setView(next);try{localStorage.setItem('cloud-manager.tools.apps.view',next);}catch{/* browser storage unavailable */}}
  function refresh(){void result.refetch();void summary.refetch();void facets.refetch();}
  function filterTag(next:string){setFilters(previous=>({...previous,tag:next}));setPage(0);}
  function filterCategory(next:string){setFilters(previous=>({...previous,category:next}));setPage(0);}
  const tagActions:TagActions={onTag:filterTag,onCategory:filterCategory,selectedTag:tag,selectedCategory:category};
  const s=summary.data;
  const f=facets.data;
  const healthCounts:Record<AppStatus,number|undefined>={UP:s?.up,DOWN:s?.down,DEGRADED:s?.degraded,PENDING:s?.pending,BLOCKED:s?.blocked,DISABLED:s?.disabled};
  const healthOptions=Object.entries(APP_STATUS).map(([value,info])=>({value,label:info.label,count:healthCounts[value as AppStatus]}));
  const providers=(f?.providers??[]).map(option=>({...option,label:providerTitle(option.value)})).sort((a,b)=>a.label.localeCompare(b.label));
  const busy=result.isFetching||summary.isFetching||facets.isFetching;
  return <div className="space-y-4 min-w-0">
    <AppPageHeader title="My Apps" subtitle="Self-hosted applications, quick access and health monitoring" breadcrumb="Tools / My Apps" icon={<AppWindow size={22}/>} metadata={s&&<><span>{s.total} apps</span><span>{s.pinned} pinned</span></>} actions={<><Button size="sm" variant="outline" disabled={busy} onClick={refresh}><RefreshCw size={15} className={busy?'animate-spin':''}/>Refresh</Button><Button size="sm" onClick={()=>setEditor({})}><Plus size={15}/>Add app</Button></>}/>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
      <SummaryTile label="All apps" value={s?.total} icon={AppWindow} color="text-sky-500" selected={!activeCount&&!search.trim()} onClick={reset}/>
      <SummaryTile label="Pinned" value={s?.pinned} icon={Star} color="text-amber-500" selected={favorite==='pinned'} onClick={()=>{setFilters(previous=>({...previous,favorite:previous.favorite==='pinned'?'':'pinned',status:''}));setPage(0);}}/>
      <SummaryTile label="Healthy checks" value={s?.up} icon={CheckCircle2} color="text-emerald-500" selected={status==='UP'} onClick={()=>filterState(status==='UP'?'':'UP')}/>
      <SummaryTile label="Failed check" value={s?.down} icon={AlertCircle} color="text-red-500" selected={status==='DOWN'} onClick={()=>filterState(status==='DOWN'?'':'DOWN')}/>
      <SummaryTile label="Restricted / redirect" value={s?.degraded} icon={Activity} color="text-amber-500" selected={status==='DEGRADED'} onClick={()=>filterState(status==='DEGRADED'?'':'DEGRADED')}/>
      <SummaryTile label="Approval required" value={s?.blocked} icon={Clock} color="text-orange-500" selected={status==='BLOCKED'} onClick={()=>filterState(status==='BLOCKED'?'':'BLOCKED')}/>
    </div>
    {summary.isError&&<p role="status" className="text-xs text-muted-foreground">Summary is unavailable. The app inventory can still be used.</p>}
    {facets.isError&&<div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 p-3 text-xs text-destructive">Could not refresh filter options. {errorMessage(facets.error)}<Button size="sm" variant="outline" onClick={()=>void facets.refetch()}>Retry filters</Button></div>}
    <div className="min-w-0 rounded-xl border bg-card">
      <div className="flex min-w-0 items-center gap-2 border-b px-3 py-2.5">
        <div className="relative min-w-0 flex-1"><Search size={15} className="absolute left-2.5 top-2.5 text-muted-foreground"/><Input className="h-9 pl-8 pr-8" maxLength={2048} placeholder={searchPlaceholder(filters.searchField,filters.searchMatch)} aria-label="Search apps" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/>
          {!!search&&<Button type="button" size="icon-sm" variant="ghost" className="absolute right-1 top-1" aria-label="Clear search" title="Clear search" onClick={()=>{setSearch('');setDebounced('');setPage(0);}}><X size={14}/></Button>}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <AppFilterPopup title="Filter My Apps" value={filters} defaults={myAppDefaults} activeCount={activeCount} onApply={applyFilters}>
            {(draft,setField)=><>
              <SearchPrecision draft={draft} setField={setField} managed/>
              <section className="space-y-2 border-t pt-3">
                <h3 className="text-xs font-semibold">Application filters</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FilterField label="Category"><AppFacetSelect label="Filter category" allLabel="All categories" value={draft.category} options={f?.categories??[]} total={s?.total} onChange={value=>setField('category',value)} className="w-full"/></FilterField>
                  <FilterField label="Tag"><AppFacetSelect label="Filter tag" allLabel="All tags" value={draft.tag} options={f?.tags??[]} total={s?.total} onChange={value=>setField('tag',value)} className="w-full"/></FilterField>
                  <FilterField label="Provider"><AppFacetSelect label="Filter provider" allLabel="All providers" value={draft.provider} options={providers} total={s?.total} onChange={value=>setField('provider',value)} className="w-full"/></FilterField>
                  <FilterField label="Hosting account"><AppFacetSelect label="Filter hosting account" allLabel="All accounts" value={draft.account} options={f?.accounts??[]} total={s?.total} onChange={value=>setField('account',value)} className="w-full"/></FilterField>
                  <FilterField label="Hosted resource"><AppFacetSelect label="Filter hosted resource" allLabel="All resources" value={draft.resource} options={f?.resources??[]} total={s?.total} onChange={value=>setField('resource',value)} className="w-full"/></FilterField>
                  <FilterField label="Environment"><AppFacetSelect label="Filter environment" allLabel="All environments" value={draft.environment} options={f?.environments??[]} total={s?.total} onChange={value=>setField('environment',value)} className="w-full"/></FilterField>
                  <FilterField label="Region"><AppFacetSelect label="Filter region" allLabel="All regions" value={draft.region} options={f?.regions??[]} total={s?.total} onChange={value=>setField('region',value)} className="w-full"/></FilterField>
                  <FilterField label="Health state"><AppFacetSelect label="Filter health state" allLabel="All health states" value={draft.status} options={healthOptions} total={s?.total} onChange={value=>setField('status',value as AppStatus|'')} className="w-full"/></FilterField>
                  <FilterField label="Monitoring"><AppFacetSelect label="Filter monitoring" allLabel="Any monitoring state" value={draft.monitor} options={binaryOptions('Monitoring enabled','Monitoring disabled',s?.monitored,s?.total)} total={s?.total} onChange={value=>setField('monitor',value as ToggleFilter)} className="w-full"/></FilterField>
                  <MetadataFilters draft={draft} setField={setField} total={s?.total} pinned={s?.pinned} withDescription={f?.withDescription} withLogo={f?.withLogo}/>
                </div>
              </section>
              <section className="space-y-2 border-t pt-3">
                <FilterField label="Sort by"><select aria-label="Sort apps" className={popupSelectClass} value={draft.sort} onChange={e=>setField('sort',e.target.value as MyAppFilters['sort'])}><option value="name">Pinned / name</option><option value="updated">Pinned / updated</option></select></FilterField>
              </section>
            </>}
          </AppFilterPopup>
          <div className="flex gap-0.5 rounded-md border p-0.5">
            <Button type="button" size="icon-sm" variant={view==='list'?'secondary':'ghost'} onClick={()=>changeView('list')} aria-label="List view" aria-pressed={view==='list'}><List size={15}/></Button>
            <Button type="button" size="icon-sm" variant={view==='cards'?'secondary':'ghost'} onClick={()=>changeView('cards')} aria-label="Card view" aria-pressed={view==='cards'}><LayoutGrid size={15}/></Button>
          </div>
        </div>
      </div>
      {result.isError?<div className="p-3"><EmptyState title="Could not load My Apps" description={errorMessage(result.error)} action={<Button size="sm" onClick={refresh}>Retry</Button>}/></div>:result.isFetching&&!result.currentData?<div role="status" className="p-8 text-center text-sm text-muted-foreground">Loading applications…</div>:!rows.length?<div className="p-3"><EmptyState title={s?.total===0?'Your app catalog is empty':'No matching applications'} description={s?.total===0?'Add any self-hosted web app, developer tool or service to get started.':'Try changing the search, tags, category or other filters.'} action={<Button size="sm" onClick={s?.total===0?()=>setEditor({}):reset}>{s?.total===0?<Plus size={15}/>:null}{s?.total===0?'Add app':'Clear filters'}</Button>}/></div>:view==='cards'?<div className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{rows.map(app=><CardApp key={app.id} app={app} {...tagActions} onEdit={()=>setEditor({app})} onDelete={()=>setDeleting(app)}/>)}</div>:<div className="max-h-[min(68dvh,760px)] overflow-auto"><table className="w-full text-xs"><thead className="sticky top-0 z-10 bg-muted text-muted-foreground"><tr className="border-b">{['Application','Provider / hosting','Category / tags','Health','Last check','Actions'].map(h=><th key={h} className="whitespace-nowrap px-3 py-2.5 text-left font-medium">{h}</th>)}</tr></thead><tbody>
        {rows.map(app=><tr key={app.id} className="border-b last:border-0 hover:bg-muted/25"><td className="p-3 min-w-[190px] max-w-[300px]"><div className="flex items-start gap-2"><AppIcon app={app}/><div className="min-w-0 flex-1"><AppLink app={app} className="block truncate text-sm"/><ShortUrl url={app.url}/><Description app={app}/></div></div></td><td className="px-3 py-2 min-w-[135px] max-w-[220px]"><ProviderLabel id={app.providerId}/><p className="truncate text-[11px] text-muted-foreground" title={[app.hostingResource,app.region,app.environment].filter(Boolean).join(' · ')}>{[app.hostingResource,app.region,app.environment].filter(Boolean).join(' · ')||'—'}</p></td><td className="px-3 py-2 min-w-[110px]"><Tags app={app} {...tagActions}/></td><td className="px-3 py-2"><HealthBadge status={app.status} stale={app.stale} running={app.probeRunning}/></td><td className="px-3 py-2 whitespace-nowrap"><div className="font-medium tabular-nums">{latency(app.lastLatencyMs)}</div><div className="text-[11px] text-muted-foreground">{dateLabel(app.lastCheckedAt)}</div></td><td className="px-3 py-2"><div className="flex items-center gap-0.5"><PinAction app={app}/><ExternalButton url={app.url} compact label={'Open '+app.name}/><Button size="icon-sm" variant="ghost" asChild><Link to={detailsPath(app.id)+'?tab=monitoring'} aria-label={'Monitoring for '+app.name} title="Monitoring"><Activity size={15}/></Link></Button><AppMenu app={app} onEdit={()=>setEditor({app})} onDelete={()=>setDeleting(app)}/></div></td></tr>)}
      </tbody></table></div>}
      <div className="flex flex-wrap justify-between items-center border-t gap-2 px-3 py-2 text-xs text-muted-foreground"><span>{total?result.currentData!.page*PAGE_SIZE+1:0}–{Math.min((result.currentData?.page??0)*PAGE_SIZE+rows.length,total)} of {total} apps {activeCount>0?`· ${activeCount} active filter${activeCount===1?'':'s'}`:''}</span><div className="flex gap-2 items-center"><Button size="sm" variant="outline" disabled={page===0||result.isFetching} onClick={()=>setPage(p=>Math.max(0,p-1))}>Previous</Button><span>{page+1}/{pageCount}</span><Button size="sm" variant="outline" disabled={page+1>=pageCount||result.isFetching} onClick={()=>setPage(p=>p+1)}>Next</Button></div></div>
    </div>
    <div className="flex items-center gap-2 text-xs text-muted-foreground"><ArrowUpRight size={14}/>Application links open in a new tab. The health state represents the latest HTTP check, not provider runtime or continuous uptime.</div>
    {editor&&<AppEditor app={editor.app} onClose={()=>setEditor(null)} onSaved={()=>{setPage(0);}}/>}
    {deleting&&<DeleteAppDialog app={deleting} onClose={()=>setDeleting(null)} onDeleted={()=>setPage(0)}/>}
  </div>;
}
