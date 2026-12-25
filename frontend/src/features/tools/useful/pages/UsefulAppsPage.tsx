import { useEffect,useMemo,useState } from 'react';
import { Bookmark,LayoutGrid,List,Plus,RefreshCw,Search,Star,Tag,X } from 'lucide-react';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '../../apps/components/AppShared';
import { errorMessage } from '../../apps/api/toolsAppsApi';
import { useGetUsefulAppsCatalogQuery,useGetUsefulAppsQuery } from '../api/usefulAppsApi';
import type { UsefulApp,UsefulSort } from '../api/types';
import { categoryGroups,selectClass } from '../components/catalogPresentation';
import { UsefulAppCard,UsefulAppRow,RemoveUsefulApp } from '../components/UsefulAppItems';
import UsefulAppEditor from '../components/UsefulAppEditor';

type View='cards'|'list';
const VIEW_KEY='cloud-manager.tools.useful-apps.view';
function initialView():View{try{return localStorage.getItem(VIEW_KEY)==='list'?'list':'cards';}catch{return 'cards';}}
const PAGE_OPTIONS=[30,60,90];
export default function UsefulAppsPage(){
  const [view,setView]=useState<View>(initialView);
  const [search,setSearch]=useState('');
  const [category,setCategory]=useState('');
  const [tag,setTag]=useState('');
  const [pinned,setPinned]=useState(false);
  const [sort,setSort]=useState<UsefulSort>('name');
  const [size,setSize]=useState(60);
  const [page,setPage]=useState(0);
  const [debounced,setDebounced]=useState({search:'',tag:''});
  const [editor,setEditor]=useState<{app?:UsefulApp}|null>(null);
  const [deleting,setDeleting]=useState<UsefulApp|null>(null);
  useEffect(()=>{
    const timer=window.setTimeout(()=>{setDebounced({search:search.trim(),tag:tag.trim()});setPage(0);},250);
    return()=>window.clearTimeout(timer);
  },[search,tag]);
  const args=useMemo(()=>({search:debounced.search||undefined,category:category||undefined,tag:debounced.tag||undefined,pinned,sort,page,size}),[debounced,category,pinned,sort,page,size]);
  const catalog=useGetUsefulAppsCatalogQuery(undefined,{refetchOnMountOrArgChange:true});
  const result=useGetUsefulAppsQuery(args,{refetchOnMountOrArgChange:true});
  const categories=catalog.data?.categories??[];
  const lookup=useMemo(()=>new Map(categories.map(c=>[c.id,c])),[categories]);
  const data=result.currentData;
  const rows=data?.content??[];
  const total=data?.totalElements??0;
  const pageCount=Math.max(1,data?.totalPages??1);
  useEffect(()=>{if(data&&page>=pageCount)setPage(pageCount-1);},[data,page,pageCount]);
  function refresh(){void result.refetch();void catalog.refetch();}
  function changeView(next:View){setView(next);try{localStorage.setItem(VIEW_KEY,next);}catch{/* storage unavailable */}}
  function reset(){setSearch('');setTag('');setDebounced({search:'',tag:''});setCategory('');setPinned(false);setSort('name');setPage(0);}
  function filterCategory(next:string){setCategory(next);setPage(0);}
  function filterTag(next:string){setTag(next);setPage(0);}
  const filtered=!!(search||tag||category||pinned);
  return <div className="min-w-0 space-y-3">
    <AppPageHeader title="Useful Apps" subtitle="Quick access to useful tools, websites and applications" breadcrumb="Tools / Useful Apps" icon={<Bookmark size={22} className="text-sky-500"/>} metadata={catalog.data&&<><span>{catalog.data.total} apps</span><span>{catalog.data.pinned} favorites</span></>}
      actions={<><Button size="sm" variant="outline" disabled={result.isFetching||catalog.isFetching} onClick={refresh}><RefreshCw size={15} className={result.isFetching||catalog.isFetching?'animate-spin':''}/>Refresh</Button><Button size="sm" disabled={!categories.length} onClick={()=>setEditor({})}><Plus size={15}/>Add app</Button></>}/>
    {catalog.isError&&<div className="flex items-center justify-between rounded-lg border border-destructive/30 p-2 text-xs text-destructive">Unable to load categories. {errorMessage(catalog.error)}<Button size="sm" variant="outline" onClick={()=>void catalog.refetch()}>Retry</Button></div>}
    <section className="min-w-0 rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-1.5 border-b p-2">
        <div className="flex items-center gap-0.5 rounded-md border p-0.5">
          <Button size="sm" className="h-7" variant={!pinned?'secondary':'ghost'} onClick={()=>{setPinned(false);setPage(0);}} aria-pressed={!pinned}>All</Button>
          <Button size="sm" className="h-7" variant={pinned?'secondary':'ghost'} onClick={()=>{setPinned(true);setPage(0);}} aria-pressed={pinned}><Star size={14} className="text-amber-500"/>Favorites</Button>
        </div>
        <label className="relative min-w-[150px] flex-1"><Search size={14} className="absolute left-2.5 top-2 text-muted-foreground"/><Input className="h-8 pl-8 text-xs" aria-label="Search applications" placeholder="Search apps, URLs, tags…" maxLength={160} value={search} onChange={e=>setSearch(e.target.value)}/></label>
        <select aria-label="Category" className={selectClass+' max-w-[185px]'} value={category} onChange={e=>filterCategory(e.target.value)}>
          <option value="">All categories</option>{categoryGroups(categories).map(([group,values])=><optgroup key={group} label={group}>{values.map(c=><option key={c.id} value={c.id}>{c.label} ({c.count})</option>)}</optgroup>)}
        </select>
        <label className="relative w-32 min-w-0"><Tag size={13} className="absolute left-2 top-2.5 text-muted-foreground"/><Input className="h-8 pl-7 text-xs" aria-label="Filter exact tag" placeholder="Exact tag" maxLength={48} value={tag} onChange={e=>setTag(e.target.value)}/></label>
        <select aria-label="Sort applications" className={selectClass} value={sort} onChange={e=>{setSort(e.target.value as UsefulSort);setPage(0);}}><option value="name">Name A–Z</option><option value="updated">Recently updated</option><option value="created">Recently added</option><option value="category">Category</option></select>
        <Button size="icon-sm" variant="ghost" title="Clear filters" aria-label="Clear filters" onClick={reset}><X size={15}/></Button>
        <div className="flex gap-0.5 rounded-md border p-0.5">
          <Button size="icon-sm" variant={view==='cards'?'secondary':'ghost'} aria-pressed={view==='cards'} aria-label="Card view" onClick={()=>changeView('cards')}><LayoutGrid size={14}/></Button>
          <Button size="icon-sm" variant={view==='list'?'secondary':'ghost'} aria-pressed={view==='list'} aria-label="List view" onClick={()=>changeView('list')}><List size={14}/></Button>
        </div>
      </div>
      {result.isError?<div className="p-2"><EmptyState title="Could not load Useful Apps" description={errorMessage(result.error)} action={<Button size="sm" onClick={refresh}>Retry</Button>}/></div>
      :!data&&result.isFetching?<div role="status" className="p-8 text-center text-xs text-muted-foreground">Loading applications…</div>
      :!rows.length?<div className="p-2"><EmptyState title={filtered?'No matching apps':'No useful apps saved'} description={filtered?'Change the category, search or tag filters.':'Add a useful website or application.'} action={<Button size="sm" disabled={!filtered&&!categories.length} onClick={filtered?reset:()=>setEditor({})}>{filtered?'Clear filters':'Add app'}</Button>}/></div>
      :<div className="max-h-[min(72dvh,900px)] overflow-auto">
        {view==='cards'?<div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,210px),1fr))] items-start gap-1.5 p-2">{rows.map(app=><UsefulAppCard key={app.id} app={app} category={lookup.get(app.category)} onEdit={()=>setEditor({app})} onDelete={()=>setDeleting(app)} onTag={filterTag} onCategory={filterCategory} selectedTag={tag}/>)}</div>
        :<table className="w-full text-xs"><thead className="sticky top-0 z-10 bg-muted text-muted-foreground"><tr>{['Application','Category','Tags','Actions'].map(h=><th key={h} className="px-2 py-2 text-left font-medium whitespace-nowrap">{h}</th>)}</tr></thead><tbody>{rows.map(app=><UsefulAppRow key={app.id} app={app} category={lookup.get(app.category)} onEdit={()=>setEditor({app})} onDelete={()=>setDeleting(app)} onTag={filterTag} onCategory={filterCategory} selectedTag={tag}/>)}</tbody></table>}
      </div>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-2 py-1.5 text-xs text-muted-foreground">
        <span>{total?(data!.page*size+1):0}–{Math.min((data?.page??0)*size+rows.length,total)} of {total} apps{result.isFetching?' · Updating…':''}</span>
        <div className="flex items-center gap-1.5"><select aria-label="Apps per page" className={selectClass} value={size} onChange={e=>{setSize(Number(e.target.value));setPage(0);}}>{PAGE_OPTIONS.map(n=><option key={n} value={n}>{n} / page</option>)}</select><Button size="sm" variant="outline" disabled={page===0||result.isFetching} onClick={()=>setPage(p=>Math.max(0,p-1))}>Previous</Button><span>{page+1}/{pageCount}</span><Button size="sm" variant="outline" disabled={page+1>=pageCount||result.isFetching} onClick={()=>setPage(p=>p+1)}>Next</Button></div>
      </div>
    </section>
    {editor&&<UsefulAppEditor app={editor.app} categories={categories} onClose={()=>setEditor(null)} onSaved={()=>setPage(0)}/>}
    {deleting&&<RemoveUsefulApp app={deleting} onClose={()=>setDeleting(null)} onDeleted={()=>setPage(0)}/>}
  </div>;
}
