import { useMemo,useState,useEffect } from 'react';
import { shallowEqual } from 'react-redux';
import { Activity, AlertCircle, ArrowDownRight, ArrowUpRight, Box, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Clock, Database, Layers, RefreshCw, Search, Server, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import AppPageHeader from '@/components/common/AppPageHeader';
import ToolsDashboardWidget from '@/features/tools/apps/components/ToolsDashboardWidget';
import { Button } from '@/components/ui/button';
import { useAppDispatch,useAppSelector } from '@/store/hooks';
import { navigationGroups } from '@/components/layout/sidebar/sidebar.config';
import { dashboardApi,useGetDashboardProviderQuery } from '../data/dashboardApi';
import { providerAdapters } from '../data/providerAdapters';
import { aggregateMetrics,counts,inventoryTotal,statusColors,statusLabels,statusOrder,type Status } from '../data/dashboardModel';
import { BarChart,Empty,formatDate,formatNumber,InventoryLink,Panel,ProviderMark,providerName,StateBadge,StatusChart } from '../components/DashboardVisuals';

const selectProviders=providerAdapters.map(adapter=>dashboardApi.endpoints.getDashboardProvider.select(adapter.id));
const selectHub=dashboardApi.endpoints.getDashboardProvider.select('huggingface:repositories');
const inputClass='h-9 min-w-0 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring';
const PAGE_SIZE=20;
function Subscription({id,interval}:{id:string;interval:number}){
  useGetDashboardProviderQuery(id,{pollingInterval:interval,refetchOnMountOrArgChange:60,refetchOnReconnect:true});
  return null;
}
function Kpi({label,value,sub,onClick,icon:Icon,color}:{label:string;value:string;sub:string;onClick?:()=>void;icon:typeof Box;color:string}){
  const body=<><div className="flex justify-between gap-2 text-xs font-medium text-muted-foreground">{label}<Icon size={17} className={color}/></div><div className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{value}</div><div className="mt-1 text-[11px] text-muted-foreground">{sub}</div></>;
  const cls='min-w-0 rounded-xl border bg-card p-4 text-left shadow-sm';
  return onClick?<button type="button" onClick={onClick} className={cls+' transition-colors hover:border-primary/60 hover:bg-muted/30'}>{body}</button>:<div className={cls}>{body}</div>;
}
type FilterStatus='all'|Status|'alerts';
type FilterRole='resource'|'all'|'account'|'scope'|'auxiliary'|'hierarchy';

export default function DashboardPage(){
  const dispatch=useAppDispatch();
  const [includeHub,setIncludeHub]=useState(false);
  const queries=useAppSelector(state=>selectProviders.map((select,i)=>includeHub&&providerAdapters[i].id==='huggingface'?selectHub(state):select(state)),shallowEqual);
  const [provider,setProvider]=useState('all');
  const [status,setStatus]=useState<FilterStatus>('all');
  const [category,setCategory]=useState('all');
  const [role,setRole]=useState<FilterRole>('resource');
  const [search,setSearch]=useState('');
  const [page,setPage]=useState(0);
  const [interval,setInterval]=useState(0);
  const [expanded,setExpanded]=useState<string[]>([]);
  const [sort,setSort]=useState<'name'|'attention'|'recent'>('attention');
  const [range,setRange]=useState<'all'|'selected'>('selected');
  const providers=useMemo(()=>providerAdapters.map((adapter,i)=>({adapter,query:queries[i]})),[queries]);
  const selection=useMemo(()=>provider==='all'?providers:providers.filter(p=>p.adapter.id===provider),[provider,providers]);
  const sources=useMemo(()=>selection.flatMap(p=>p.query.data?.sources??[]),[selection]);
  const rows=useMemo(()=>sources.flatMap(s=>s.rows),[sources]);
  const resourceRows=useMemo(()=>rows.filter(r=>r.role==='resource'),[rows]);
  const [region,setRegion]=useState('all');
  const states=counts(resourceRows);
  const total=inventoryTotal(sources,'resource');
  const knownScopes=inventoryTotal(sources,'scope');
  const knownAccounts=inventoryTotal(sources,'account');
  const knownAux=inventoryTotal(sources,'auxiliary');
  const allSources=selection.reduce((n,p)=>n+p.adapter.sources.reduce((s,r)=>s+r.parts.length,0)+(includeHub&&p.adapter.id==='huggingface'?2:0),0);
  const completed=sources.filter(s=>!s.error&&!s.partial).length;
  const errors=sources.filter(s=>s.error).length;
  const sampled=sources.filter(s=>s.partial&&!s.error).length;
  const busy=providers.some(p=>p.query.isLoading||p.query.isUninitialized);
  const refreshing=providers.some(p=>p.query.status==='pending');
  const hasData=sources.some(s=>s.total!==null||s.rows.length>0);
  const incomplete=completed<allSources;
  const lastFetch=Math.max(0,...selection.map(p=>p.query.data?.fetchedAt??0));
  const alerts=rows.filter(r=>r.role!=='auxiliary'&&(r.alerts.length>0||r.status==='attention'));
  const alertsByPriority=[...alerts].sort((a,b)=>Number(b.status==='attention')-Number(a.status==='attention')||b.alerts.length-a.alerts.length);
  const metricRows=range==='all'?providers.flatMap(p=>p.query.data?.sources.flatMap(s=>s.rows)??[]):rows;
  const metrics=aggregateMetrics(metricRows);
  const categories=useMemo(()=>{
    const map=new Map<string,number>();
    for(const s of sources)if(s.role==='resource')map.set(s.category,(map.get(s.category)??0)+(s.total??s.rows.length));
    return [...map.entries()].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  },[sources]);
  const regions=useMemo(()=>{
    const map=new Map<string,number>();for(const r of resourceRows)if(r.region)map.set(r.region,(map.get(r.region)??0)+1);
    return [...map.entries()].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  },[resourceRows]);
  const options=Array.from(new Set(rows.map(r=>r.category))).sort();
  const filtered=rows.filter(r=>(role==='all'||r.role===role||(role==='hierarchy'&&(r.role==='account'||r.role==='scope')))&&(region==='all'||r.region===region)&&(category==='all'||r.category===category)&&
    (status==='all'||(status==='alerts'?r.role!=='auxiliary'&&(r.status==='attention'||r.alerts.length>0):r.status===status))&&
    (!search||[r.name,r.rawStatus,r.category,r.region,providerName(r.provider),r.source,...r.alerts].some(v=>v.toLowerCase().includes(search.toLowerCase()))));
  filtered.sort((a,b)=>sort==='recent'?(Date.parse(b.syncedAt)||0)-(Date.parse(a.syncedAt)||0):sort==='attention'?Number(b.status==='attention'||b.alerts.length>0)-Number(a.status==='attention'||a.alerts.length>0)||a.name.localeCompare(b.name):a.name.localeCompare(b.name));
  const pageCount=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
  const currentPage=Math.min(page,pageCount-1);
  useEffect(()=>setPage(0),[provider,status,category,role,search,sort,region]);
  const reset=()=>{setProvider('all');setStatus('all');setCategory('all');setRole('resource');setSearch('');setRegion('all');setPage(0);};
  const focusExplorer=()=>requestAnimationFrame(()=>document.getElementById('dashboard-inventory')?.scrollIntoView({behavior:'smooth',block:'start'}));
  const selectStatus=(s:FilterStatus)=>{setStatus(s);setRole(s==='alerts'?'all':'resource');setCategory('all');setSearch('');setRegion('all');focusExplorer();};
  const selectCategory=(c:string)=>{setRole('resource');setCategory(c);setStatus('all');setSearch('');setRegion('all');focusExplorer();};
  const refresh=()=>dispatch(dashboardApi.util.invalidateTags(['DashboardInventory']));
  const toggle=(id:string)=>setExpanded(prev=>prev.includes(id)?prev.filter(p=>p!==id):[...prev,id]);
  const navMissing=navigationGroups.filter(g=>g.kind!=='workspace'&&!providerAdapters.some(a=>a.id===g.id));

  // Actual completed snapshots from this browser visit only, never fabricated time series.
  const [history,setHistory]=useState<{time:number;ready:number;attention:number;total:number}[]>([]);
  const fullSnapshots=queries.every(q=>q.data&&q.status!=='pending'&&q.data.sources.every(s=>!s.partial&&!s.error));
  const fullTime=Math.max(0,...queries.map(q=>q.data?.fetchedAt??0));
  useEffect(()=>{setHistory([]);},[includeHub]);
  useEffect(()=>{
    if(!fullSnapshots||!fullTime)return;
    const allResources=queries.flatMap(q=>q.data?.sources.flatMap(s=>s.rows.filter(r=>r.role==='resource'))??[]);
    const c=counts(allResources);
    setHistory(prev=>prev[prev.length-1]?.time===fullTime?prev:[...prev,{time:fullTime,ready:c.ready,attention:c.attention,total:allResources.length}].slice(-12));
  },[fullSnapshots,fullTime,queries]);
  return <div className="space-y-4 pb-5">
    {providerAdapters.map(p=><Subscription key={p.id} id={includeHub&&p.id==='huggingface'?'huggingface:repositories':p.id} interval={interval}/>)}
    <AppPageHeader title="Dashboard" subtitle="Multi-cloud inventory and operational insights" breadcrumb="Workspace / Dashboard" icon={<Activity size={22}/>} metadata={<><span className="flex items-center gap-1.5"><Clock size={14}/>{lastFetch?'Read '+formatDate(lastFetch):'Awaiting inventory'}</span><span className="flex items-center gap-1.5"><span className={'size-2 rounded-full '+(refreshing?'animate-pulse bg-blue-500':incomplete?'bg-amber-500':'bg-emerald-500')}/>{refreshing?'Reading inventory':incomplete?'Partial coverage':'Inventory loaded'}</span></>} actions={<>
      <label className="flex items-center gap-2 text-xs text-muted-foreground">Auto refresh<select aria-label="Automatic refresh interval" className={inputClass} value={interval} onChange={e=>setInterval(Number(e.target.value))}><option value={0}>Off</option><option value={60000}>1 min</option><option value={120000}>2 min</option><option value={300000}>5 min</option></select></label>
      <Button size="sm" variant="outline" onClick={refresh} disabled={refreshing}><RefreshCw size={15} className={refreshing?'animate-spin':''}/>Refresh</Button></>}/>
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant={provider==='all'?'default':'outline'} onClick={()=>{setProvider('all');setCategory('all');setRegion('all');}}><Layers size={14}/>All providers</Button>
      {providerAdapters.map(a=><button key={a.id} type="button" onClick={()=>{setProvider(a.id);setCategory('all');setRegion('all');}} aria-pressed={provider===a.id} className={'inline-flex h-8 items-center rounded-md border px-2.5 text-xs font-medium '+(provider===a.id?'border-primary bg-primary/10':'bg-card hover:bg-muted')}><ProviderMark id={a.id}/></button>)}
      <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={includeHub} onChange={e=>setIncludeHub(e.target.checked)}/><ProviderMark id="huggingface"/> Live models / datasets</label>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
      <Kpi label="Resource records" value={hasData?formatNumber(total):'—'} sub={incomplete?'Known inventory · partial coverage':'Across included resource categories'} onClick={()=>selectStatus('all')} icon={Box} color="text-sky-500"/>
      <Kpi label="Ready / active" value={hasData?formatNumber(states.ready):'—'} sub="Reported provider state" onClick={()=>selectStatus('ready')} icon={CheckCircle2} color="text-emerald-500"/>
      <Kpi label="Stopped / inactive" value={hasData?formatNumber(states.inactive):'—'} sub="Reported state, not necessarily an error" onClick={()=>selectStatus('inactive')} icon={ArrowDownRight} color="text-slate-500"/>
      <Kpi label="Needs attention" value={hasData?formatNumber(states.attention):'—'} sub={formatNumber(alerts.length)+' records with signals'} onClick={()=>selectStatus('alerts')} icon={AlertCircle} color="text-red-500"/>
      <Kpi label="Accounts / scopes" value={hasData?formatNumber(knownAccounts+knownScopes):'—'} sub={formatNumber(knownAccounts)+' accounts · '+formatNumber(knownScopes)+' scopes'} onClick={()=>{setRole('hierarchy');setStatus('all');setCategory('all');setSearch('');setRegion('all');focusExplorer();}} icon={Layers} color="text-violet-500"/>
      <Kpi label="Inventory coverage" value={allSources?Math.round(completed/allSources*100)+'%':'—'} sub={completed+'/'+allSources+' complete · '+errors+' failed'} icon={Database} color="text-amber-500"/>
    </div>
    {(incomplete||navMissing.length>0)&&<div role="status" className="flex flex-wrap items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-300"><CircleHelp size={16} className="shrink-0"/><div className="flex-1">{busy||refreshing?'Inventory is loading independently by provider. ':''}{errors>0?errors+' sources could not be read. ':''}{sampled>0?sampled+' sources have capped or incomplete record coverage. ':''}{incomplete?'Counts reflect available data only; charts use the analyzed records. ':''}{navMissing.length>0?'Some navigation providers do not yet have adapters.':''}</div><button type="button" onClick={()=>{setExpanded(selection.map(p=>p.adapter.id));requestAnimationFrame(()=>document.getElementById('dashboard-provider-overview')?.scrollIntoView({behavior:'smooth',block:'start'}));}} className="underline">Inspect sources</button></div>}
    <ToolsDashboardWidget/>
    <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
      <Panel title="Resource state" subtitle="Latest reported state, not a synthetic uptime check"><StatusChart counts={states} onSelect={selectStatus}/></Panel>
      <Panel title="Resource distribution" subtitle="Inventory counts by category"><div className="max-h-64 overflow-y-auto"><BarChart items={categories} onSelect={selectCategory} label="Resource category distribution"/></div></Panel>
    </div>
    <div id="dashboard-provider-overview" className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <Panel title="Provider overview" subtitle="Click a provider to expand source coverage and inventory links" action={<Button size="sm" variant="ghost" onClick={()=>setExpanded(expanded.length?[]:selection.map(p=>p.adapter.id))}>{expanded.length?'Collapse':'Expand all'}</Button>}>
        <div className="overflow-x-auto"><table className="w-full text-xs"><thead className="text-muted-foreground"><tr className="border-b"><th className="py-2 text-left font-medium">Provider</th><th className="px-2 text-right font-medium">Resources</th><th className="px-2 text-left font-medium">State mix</th><th className="px-2 text-right font-medium">Sources</th></tr></thead>
          {selection.map(({adapter,query})=>{
            const s=query.data?.sources??[];const rc=s.flatMap(x=>x.rows.filter(r=>r.role==='resource'));const c=counts(rc);
            const count=inventoryTotal(s,'resource');const complete=s.filter(r=>!r.partial&&!r.error).length;const expected=adapter.sources.reduce((n,r)=>n+r.parts.length,0)+(includeHub&&adapter.id==='huggingface'?2:0);
            const isExpanded=expanded.includes(adapter.id);
            return <tbody key={adapter.id} className="border-b last:border-0"><tr className="hover:bg-muted/30"><td className="py-2"><button type="button" onClick={()=>toggle(adapter.id)} aria-expanded={isExpanded} className="flex items-center gap-1.5 text-left font-medium">{isExpanded?<ChevronDown size={13}/>:<ChevronRight size={13}/>}<ProviderMark id={adapter.id}/></button></td><td className="px-2 text-right font-semibold tabular-nums">{s.some(x=>x.total!==null)?formatNumber(count):'—'}</td><td className="min-w-[115px] px-2"><div className="flex h-2 overflow-hidden rounded-full bg-muted" title={statusOrder.map(k=>statusLabels[k]+': '+c[k]).join(' · ')}>{statusOrder.map(k=><div key={k} style={{backgroundColor:statusColors[k],width:(rc.length?c[k]/rc.length*100:0)+'%'}}/>)}</div></td><td className="px-2 text-right whitespace-nowrap text-muted-foreground">{query.status==='pending'&&!query.data?'Loading':complete+'/'+expected}</td></tr>
            {isExpanded&&<tr><td colSpan={4} className="bg-muted/25 p-3"><div className="space-y-1.5">{s.length?s.map(x=><div key={x.id} className="flex flex-wrap items-center gap-x-2 gap-y-1"><InventoryLink href={x.href}>{x.label}</InventoryLink><span className="text-muted-foreground">{x.role==='resource'?'':x.role}</span><span className="ml-auto tabular-nums">{x.total===null?'—':formatNumber(x.total)}</span>{x.error?<span className="text-red-500">{x.error}</span>:x.partial?<span className="text-amber-600 dark:text-amber-400">{x.rows.length} analyzed</span>:null}</div>):<span className="text-muted-foreground">Awaiting inventory.</span>}{adapter.notes?.map(note=><p key={note} className="text-[11px] leading-relaxed text-muted-foreground">{note}</p>)}<Button variant="outline" size="sm" onClick={()=>dispatch(dashboardApi.util.invalidateTags([{type:'DashboardInventory',id:adapter.id}]))} disabled={query.status==='pending'}><RefreshCw size={13}/>Read provider</Button></div></td></tr>}</tbody>;
          })}
        </table></div>
      </Panel>
      <Panel title="Attention & operational signals" subtitle="Provider failures, freshness, expiry and exposure indicators" action={<Button variant="ghost" size="sm" onClick={()=>selectStatus('alerts')}>View {alerts.length}</Button>}>
        <div className="max-h-[360px] space-y-2 overflow-y-auto">{alertsByPriority.length?alertsByPriority.slice(0,12).map(r=><div key={r.key} className="rounded-lg border px-3 py-2.5"><div className="flex items-center gap-2"><AlertCircle size={15} className={r.status==='attention'?'shrink-0 text-red-500':'shrink-0 text-amber-500'}/><span className="min-w-0 flex-1 truncate text-sm font-medium" title={r.name}>{r.name}</span><InventoryLink href={r.detailHref??r.href}>Open</InventoryLink></div><div className="ml-5 mt-1 text-xs text-muted-foreground"><ProviderMark id={r.provider}/><div className="mt-1 break-words">{[...(r.status==='attention'?[r.rawStatus||'Reported attention state']:[]),...r.alerts].join(' · ')}</div></div></div>):<Empty>{incomplete?'No signals in the data read so far. Some inventory may not be available.':'No attention signals in the included inventory.'}</Empty>}</div>
      </Panel>
    </div>
    <Panel title="Capacity & inventory metrics" subtitle="Totals from fields actually reported; allocations and storage are not live CPU or memory utilization." action={<select aria-label="Metric provider scope" className={inputClass} value={range} onChange={e=>setRange(e.target.value as typeof range)}><option value="selected">Selected providers</option><option value="all">All providers</option></select>}>
      {metrics.length?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{metrics.map(m=><div key={m.id+'|'+m.unit} className="rounded-lg border p-3"><div className="text-xs text-muted-foreground">{m.label}</div><div className="mt-1 text-xl font-semibold tabular-nums">{formatNumber(m.value)} <span className="text-xs font-normal text-muted-foreground">{m.unit}</span></div><div className="mt-1 text-[11px] text-muted-foreground">{m.reported} reporting records</div></div>)}</div>:<Empty>No capacity or storage fields reported yet.</Empty>}
    </Panel>
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Region distribution" subtitle="Analyzed resource records with a reported region"><div className="max-h-56 overflow-y-auto"><BarChart items={regions} label="Region distribution" onSelect={r=>{setRegion(r);setRole('resource');setCategory('all');setStatus('all');setSearch('');focusExplorer();}}/></div></Panel>
      <Panel title="Inventory freshness" subtitle="Based on each record's stored synchronization timestamp.">
        <div className="space-y-2">{[{label:'Synced in the last 24h',count:resourceRows.filter(r=>r.syncedAt&&Date.now()-Date.parse(r.syncedAt)<=86400000).length,color:'bg-emerald-600'},{label:'Older than 24h',count:resourceRows.filter(r=>r.syncedAt&&Date.now()-Date.parse(r.syncedAt)>86400000).length,color:'bg-amber-500'},{label:'No timestamp reported',count:resourceRows.filter(r=>!r.syncedAt).length,color:'bg-slate-400'}].map(m=><div key={m.label}><div className="mb-1 flex justify-between text-xs"><span>{m.label}</span><b>{formatNumber(m.count)}</b></div><div className="h-2 rounded-full bg-muted"><div className={'h-full rounded-full '+m.color} style={{width:(resourceRows.length?m.count/resourceRows.length*100:0)+'%'}}/></div></div>)}</div>
      </Panel>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Inventory layers" subtitle="Keep hierarchy and historical records separate from workload totals"><div className="grid grid-cols-2 gap-3 text-xs">{[{label:'Accounts',n:knownAccounts,r:'account'},{label:'Organizations / scopes',n:knownScopes,r:'scope'},{label:'Resource records',n:total,r:'resource'},{label:'Assets / history',n:knownAux,r:'auxiliary'}].map(item=><button type="button" key={item.r} onClick={()=>{setRole(item.r as FilterRole);setStatus('all');setCategory('all');setSearch('');setRegion('all');focusExplorer();}} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-left hover:bg-muted"><span>{item.label}</span><span className="font-semibold tabular-nums">{formatNumber(item.n)}</span></button>)}</div></Panel>
      <Panel title="Session trend" subtitle="Only fully covered inventory readings in this open dashboard session.">
        {history.length<2?<Empty>At least two complete inventory readings are required. Refresh or enable automatic refresh to collect real observations.</Empty>:<div className="space-y-2">{history.map((h,i)=><div key={h.time} className="flex items-center gap-2 text-xs"><span className="w-20 shrink-0 text-muted-foreground">{new Date(h.time).toLocaleTimeString()}</span><div className="flex h-3 flex-1 overflow-hidden rounded-full bg-muted" title={h.ready+' ready; '+h.attention+' attention; '+h.total+' records'}><div className="bg-emerald-600" style={{width:(h.total?h.ready/h.total*100:0)+'%'}}/><div className="bg-red-500" style={{width:(h.total?h.attention/h.total*100:0)+'%'}}/></div><span className="w-16 text-right tabular-nums">{i>0&&h.ready>history[i-1].ready&&<ArrowUpRight className="inline text-emerald-500" size={12}/>} {h.ready}/{h.total}</span></div>)}</div>}
      </Panel>
    </div>
    <section id="dashboard-inventory"><Panel title="Resource explorer" subtitle={formatNumber(filtered.length)+' matching analyzed records'} action={<Button variant="ghost" size="sm" onClick={reset}><X size={14}/>Reset filters</Button>}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><label className="relative min-w-[170px] flex-1"><Search size={15} className="absolute left-3 top-3 text-muted-foreground"/><input aria-label="Search inventory" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, region, state…" className={inputClass+' w-full pl-9'}/></label>
      <select aria-label="Inventory layer" className={inputClass} value={role} onChange={e=>{setRole(e.target.value as FilterRole);setCategory('all');}}><option value="resource">Resources</option><option value="account">Accounts</option><option value="scope">Scopes</option><option value="hierarchy">Accounts & scopes</option><option value="auxiliary">Assets / history</option><option value="all">All records</option></select>
      <select aria-label="State filter" className={inputClass} value={status} onChange={e=>setStatus(e.target.value as FilterStatus)}><option value="all">All states</option><option value="alerts">Attention signals</option>{statusOrder.map(s=><option key={s} value={s}>{statusLabels[s]}</option>)}</select>
      <select aria-label="Category filter" className={inputClass} value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All categories</option>{options.map(o=><option key={o} value={o}>{o}</option>)}</select>
      <select aria-label="Region filter" className={inputClass} value={region} onChange={e=>setRegion(e.target.value)}><option value="all">All regions</option>{Array.from(new Set(rows.map(r=>r.region).filter(Boolean))).sort().map(r=><option key={r} value={r}>{r}</option>)}</select>
      <select aria-label="Sort inventory" className={inputClass} value={sort} onChange={e=>setSort(e.target.value as typeof sort)}><option value="attention">Attention first</option><option value="name">Name A–Z</option><option value="recent">Last sync</option></select></div>
      <div className="max-h-[510px] overflow-auto rounded-lg border"><table className="w-full text-xs"><thead className="sticky top-0 z-10 border-b bg-muted text-muted-foreground"><tr>{['Name / type','Provider','Reported state','Region','Last sync',''].map((c,i)=><th key={i} className="whitespace-nowrap px-3 py-2.5 text-left font-medium">{c}</th>)}</tr></thead><tbody>
      {filtered.slice(currentPage*PAGE_SIZE,(currentPage+1)*PAGE_SIZE).map(r=><tr key={r.key} className="border-b last:border-0 hover:bg-muted/30"><td className="max-w-[260px] px-3 py-2.5"><div className="truncate font-medium" title={r.name}>{r.name}</div><div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">{r.category}{r.alerts.length>0&&<span title={r.alerts.join(' · ')}><AlertCircle size={12} className="text-amber-500" aria-label={r.alerts.join(', ')}/></span>}</div>{r.metrics.length>0&&<details className="mt-1 text-[11px] text-muted-foreground"><summary className="cursor-pointer">Metrics ({r.metrics.length})</summary>{r.metrics.map(m=><div key={m.id} className="flex justify-between gap-2"><span>{m.label}</span><span className="font-medium tabular-nums">{formatNumber(m.value)} {m.unit}</span></div>)}</details>}</td><td className="px-3 py-2 whitespace-nowrap"><ProviderMark id={r.provider}/></td><td className="px-3 py-2"><StateBadge status={r.status}/>{r.rawStatus&&<div className="mt-0.5 max-w-[180px] truncate text-[10px] text-muted-foreground" title={r.rawStatus}>{r.rawStatus}</div>}</td><td className="px-3 py-2 text-muted-foreground">{r.region||'—'}</td><td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{r.syncedAt?formatDate(r.syncedAt):'—'}</td><td className="px-3 py-2"><InventoryLink href={r.detailHref??r.href}>{r.detailHref?'Details':'Inventory'}</InventoryLink></td></tr>)}
      </tbody></table>{!filtered.length&&<Empty>{refreshing?'Loading inventory…':'No analyzed records match the selected filters.'}</Empty>}</div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{filtered.length?currentPage*PAGE_SIZE+1:0}–{Math.min((currentPage+1)*PAGE_SIZE,filtered.length)} of {filtered.length} records</span><div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</Button><span>{currentPage+1}/{pageCount}</span><Button size="sm" variant="outline" disabled={currentPage+1>=pageCount} onClick={()=>setPage(currentPage+1)}>Next</Button></div></div>
    </Panel></section>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>Dashboard reads existing inventory; optional Hub repositories use live read-only requests. Refresh does not start a remote sync or change resources. Provider-specific monitoring remains available in navigation.</span><Link className="flex items-center gap-1 hover:underline" to="/instabox/machines"><Server size={13}/>Infrastructure inventory</Link></div>
  </div>;
}
