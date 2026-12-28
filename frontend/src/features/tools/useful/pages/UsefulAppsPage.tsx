import { useEffect,useMemo,useState } from 'react';
import { Bookmark,LayoutGrid,List,Plus,RefreshCw,Search,X } from 'lucide-react';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '../../apps/components/AppShared';
import AppFacetSelect from '../../apps/components/AppFacetSelect';
import { AppFilterPopup,FilterField,SearchPrecision,MetadataFilters,popupSelectClass } from '../../apps/components/AppFilterPopup';
import { usefulAppDefaults,countActive,commonQuery,searchPlaceholder,type UsefulAppFilters } from '../../apps/components/appCatalogFilters';
import { errorMessage } from '../../apps/api/toolsAppsApi';
import { useGetUsefulAppsCatalogQuery,useGetUsefulAppsQuery } from '../api/usefulAppsApi';
import type { UsefulApp,UsefulQuery } from '../api/types';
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
  const [filters,setFilters]=useState<UsefulAppFilters>(usefulAppDefaults);
  const activeCount=countActive(filters,usefulAppDefaults());
  const tag=filters.tag;
  const [size,setSize]=useState(60);
  const [page,setPage]=useState(0);
  const [debounced,setDebounced]=useState('');
  const [editor,setEditor]=useState<{app?:UsefulApp}|null>(null);
  const [deleting,setDeleting]=useState<UsefulApp|null>(null);
  useEffect(()=>{
    const timer=window.setTimeout(()=>{setDebounced(search.trim());setPage(0);},250);
    return()=>window.clearTimeout(timer);
  },[search]);
  const args=useMemo<UsefulQuery>(()=>({search:debounced||undefined,...commonQuery(filters),sort:filters.sort,page,size}),[debounced,filters,page,size]);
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
  function reset(){setSearch('');setDebounced('');setFilters(usefulAppDefaults());setPage(0);}
  function applyFilters(next:UsefulAppFilters){setFilters(next);setDebounced(search.trim());setPage(0);}
  function filterCategory(next:string){setFilters(previous=>({...previous,category:next}));setPage(0);}
  function filterTag(next:string){setFilters(previous=>({...previous,tag:next.toLowerCase()}));setPage(0);}
  const filtered=!!(search.trim()||activeCount);
  return <div className="min-w-0 space-y-3">
    <AppPageHeader title="Useful Apps" subtitle="Quick access to useful tools, websites and applications" breadcrumb="Tools / Useful Apps" icon={<Bookmark size={22} className="text-sky-500"/>} metadata={catalog.data&&<><span>{catalog.data.total} apps</span><span>{catalog.data.pinned} favorites</span></>}
      actions={<><Button size="sm" variant="outline" disabled={result.isFetching||catalog.isFetching} onClick={refresh}><RefreshCw size={15} className={result.isFetching||catalog.isFetching?'animate-spin':''}/>Refresh</Button><Button size="sm" disabled={!categories.length} onClick={()=>setEditor({})}><Plus size={15}/>Add app</Button></>}/>
    {catalog.isError&&<div className="flex items-center justify-between rounded-lg border border-destructive/30 p-2 text-xs text-destructive">Unable to load filter options. {errorMessage(catalog.error)}<Button size="sm" variant="outline" onClick={()=>void catalog.refetch()}>Retry</Button></div>}
    <section className="min-w-0 rounded-xl border bg-card">
      <div className="flex min-w-0 items-center gap-2 border-b px-3 py-2.5">
        <div className="relative min-w-0 flex-1"><Search size={15} className="absolute left-2.5 top-2.5 text-muted-foreground"/><Input className="h-9 pl-8 pr-8" aria-label="Search applications" placeholder={searchPlaceholder(filters.searchField,filters.searchMatch)} maxLength={2048} value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/>
          {!!search&&<Button type="button" size="icon-sm" variant="ghost" className="absolute right-1 top-1" title="Clear search" aria-label="Clear search" onClick={()=>{setSearch('');setDebounced('');setPage(0);}}><X size={14}/></Button>}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <AppFilterPopup title="Filter Useful Apps" value={filters} defaults={usefulAppDefaults} activeCount={activeCount} onApply={applyFilters}>
            {(draft,setField)=><>
              <SearchPrecision draft={draft} setField={setField}/>
              <section className="space-y-2 border-t pt-3">
                <h3 className="text-xs font-semibold">Bookmark filters</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FilterField label="Category">
                    <select aria-label="Filter category" className={popupSelectClass} value={draft.category} onChange={e=>setField('category',e.target.value)}>
                      <option value="">All categories{catalog.data?` (${catalog.data.total})`:''}</option>
                      {draft.category&&!categories.some(c=>c.id===draft.category)&&<option value={draft.category}>{draft.category}</option>}
                      {categoryGroups(categories).map(([group,values])=><optgroup key={group} label={group}>{values.map(c=><option key={c.id} value={c.id}>{c.label} ({c.count})</option>)}</optgroup>)}
                    </select>
                  </FilterField>
                  <FilterField label="Tag"><AppFacetSelect label="Filter tag" allLabel="All tags" value={draft.tag} options={catalog.data?.tags??[]} total={catalog.data?.total} onChange={value=>setField('tag',value)} className="w-full"/></FilterField>
                  <MetadataFilters draft={draft} setField={setField} total={catalog.data?.total} pinned={catalog.data?.pinned} withDescription={catalog.data?.withDescription} withLogo={catalog.data?.withLogo}/>
                </div>
              </section>
              <section className="space-y-2 border-t pt-3">
                <FilterField label="Sort by"><select aria-label="Sort applications" className={popupSelectClass} value={draft.sort} onChange={e=>setField('sort',e.target.value as UsefulAppFilters['sort'])}><option value="name">Name A–Z</option><option value="updated">Recently updated</option><option value="created">Recently added</option><option value="category">Category</option></select></FilterField>
              </section>
            </>}
          </AppFilterPopup>
          <div className="flex gap-0.5 rounded-md border p-0.5">
            <Button type="button" size="icon-sm" variant={view==='list'?'secondary':'ghost'} aria-pressed={view==='list'} aria-label="List view" onClick={()=>changeView('list')}><List size={15}/></Button>
            <Button type="button" size="icon-sm" variant={view==='cards'?'secondary':'ghost'} aria-pressed={view==='cards'} aria-label="Card view" onClick={()=>changeView('cards')}><LayoutGrid size={15}/></Button>
          </div>
        </div>
      </div>
      {result.isError?<div className="p-2"><EmptyState title="Could not load Useful Apps" description={errorMessage(result.error)} action={<Button size="sm" onClick={refresh}>Retry</Button>}/></div>
      :!data&&result.isFetching?<div role="status" className="p-8 text-center text-xs text-muted-foreground">Loading applications…</div>
      :!rows.length?<div className="p-2"><EmptyState title={filtered?'No matching apps':'No useful apps saved'} description={filtered?'Change the category, search or tag filters.':'Add a useful website or application.'} action={<Button size="sm" disabled={!filtered&&!categories.length} onClick={filtered?reset:()=>setEditor({})}>{filtered?'Clear filters':'Add app'}</Button>}/></div>
      :view==='cards'?<div className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{rows.map(app=><UsefulAppCard key={app.id} app={app} category={lookup.get(app.category)} onEdit={()=>setEditor({app})} onDelete={()=>setDeleting(app)} onTag={filterTag} onCategory={filterCategory} selectedTag={tag}/>)}</div>
      :<div className="max-h-[min(68dvh,760px)] overflow-auto"><table className="w-full text-xs"><thead className="sticky top-0 z-10 bg-muted text-muted-foreground"><tr className="border-b">{['Application','Category / tags','Updated','Actions'].map(h=><th key={h} className="whitespace-nowrap px-3 py-2.5 text-left font-medium">{h}</th>)}</tr></thead><tbody>{rows.map(app=><UsefulAppRow key={app.id} app={app} category={lookup.get(app.category)} onEdit={()=>setEditor({app})} onDelete={()=>setDeleting(app)} onTag={filterTag} onCategory={filterCategory} selectedTag={tag}/>)}</tbody></table></div>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-2 py-1.5 text-xs text-muted-foreground">
        <span>{total?(data!.page*size+1):0}–{Math.min((data?.page??0)*size+rows.length,total)} of {total} apps{activeCount>0?` · ${activeCount} active filter${activeCount===1?'':'s'}`:''}{result.isFetching?' · Updating…':''}</span>
        <div className="flex items-center gap-1.5"><select aria-label="Apps per page" className={selectClass} value={size} onChange={e=>{setSize(Number(e.target.value));setPage(0);}}>{PAGE_OPTIONS.map(n=><option key={n} value={n}>{n} / page</option>)}</select><Button size="sm" variant="outline" disabled={page===0||result.isFetching} onClick={()=>setPage(p=>Math.max(0,p-1))}>Previous</Button><span>{page+1}/{pageCount}</span><Button size="sm" variant="outline" disabled={page+1>=pageCount||result.isFetching} onClick={()=>setPage(p=>p+1)}>Next</Button></div>
      </div>
    </section>
    {editor&&<UsefulAppEditor app={editor.app} categories={categories} onClose={()=>setEditor(null)} onSaved={()=>setPage(0)}/>}
    {deleting&&<RemoveUsefulApp app={deleting} onClose={()=>setDeleting(null)} onDeleted={()=>setPage(0)}/>}
  </div>;
}
