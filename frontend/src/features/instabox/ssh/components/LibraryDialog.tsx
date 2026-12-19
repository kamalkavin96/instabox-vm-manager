import { useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Check, Code, Coffee, Container, Database, Globe, HardDrive, Keyboard, Package, Pencil, Pin, Play, Plus, RefreshCw, Search, Server, Terminal, Trash2, Workflow } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { LibraryDraft, LibraryItem, LibraryKind } from '../types/library.types';
import { libraryError } from '../services/workspaceLibraryApi';
import { newDraft, recipeSource, validateDraft } from '../utils/library.utils';

const ICONS = { package:Package, database:Database, container:Container, server:Server, globe:Globe, code:Code, coffee:Coffee, storage:HardDrive, terminal:Terminal, keyboard:Keyboard, workflow:Workflow };
const TITLES: Record<LibraryKind,string> = {command:'Command library',shortcut:'Keyboard shortcuts',software:'Software recipes'};
const field = 'h-8 w-full min-w-0 rounded-md border bg-background px-2 text-xs';
const area = 'w-full rounded-md border bg-background p-2 font-mono text-xs';
const date = (s: string) => { const d = new Date(s); return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString(); };

export function ItemIcon({icon}: {icon: string}) {
  const Icon = ICONS[icon as keyof typeof ICONS] ?? Package;
  return <Icon className="size-4 shrink-0" />;
}

interface Props {
  kind: LibraryKind;
  items: LibraryItem[];
  loading: boolean;
  busy: boolean;
  error: string;
  targetCount: number;
  onClose: () => void;
  onReload: () => void;
  onSave: (draft: LibraryDraft,id?: string) => Promise<LibraryItem>;
  onDelete: (item: LibraryItem) => Promise<void>;
  onRun: (item: LibraryItem,step?: number) => void;
}

export default function LibraryDialog(p: Readonly<Props>) {
  const [search,setSearch] = useState('');
  const [draft,setDraft] = useState<LibraryDraft | null>(null);
  const [editId,setEditId] = useState<string>();
  const [detail,setDetail] = useState<string | null>(null);
  const [deleting,setDeleting] = useState<string | null>(null);
  const [formError,setFormError] = useState('');
  const list = useMemo(() => p.items.filter(i=>i.kind===p.kind && [i.name,i.category,i.description].join(' ').toLowerCase().includes(search.toLowerCase()))
    .sort((a,b)=>Number(b.pinned)-Number(a.pinned)||a.name.localeCompare(b.name)),[p.items,p.kind,search]);
  const viewed = p.items.find(i=>i.id===detail);
  const edit = (item?: LibraryItem) => {
    setFormError(''); setDeleting(null); setEditId(item?.id);
    setDraft(item ? {...item, steps:item.steps.map(s=>({...s}))} : newDraft(p.kind));
  };
  const patch = (value: Partial<LibraryDraft>) => setDraft(old=>old ? {...old,...value} : old);
  const save = async () => {
    if (!draft) return;
    try {
      setFormError(''); validateDraft(draft);
      const saved = await p.onSave(draft,editId);
      toast.success('Saved ' + saved.name); setDraft(null); setDetail(saved.kind==='software'?saved.id:null);
    } catch(e) {setFormError(libraryError(e));}
  };
  const remove = async (item: LibraryItem) => {
    if (deleting!==item.id) {setDeleting(item.id);return;}
    try {await p.onDelete(item);setDeleting(null);setDetail(null);toast.success('Deleted ' + item.name);}
    catch(e){toast.error(libraryError(e));}
  };
  const move = (index: number,delta: number) => {
    if (!draft) return;
    const steps = [...draft.steps]; const next = index+delta;
    if (next<0 || next>=steps.length) return;
    [steps[index],steps[next]] = [steps[next],steps[index]]; patch({steps});
  };
  const controls = (item: LibraryItem) => <div className="flex flex-wrap items-center gap-1">
    <Button size="icon-sm" variant="ghost" title="Edit" aria-label={'Edit '+item.name} disabled={p.busy||p.loading} onClick={()=>edit(item)}><Pencil className="size-3.5"/></Button>
    <Button size="icon-sm" variant="ghost" title="Duplicate" aria-label={'Duplicate '+item.name} disabled={p.busy||p.loading} onClick={()=>{edit(item);setEditId(undefined);setDraft({...item,name:item.name+' (copy)',version:'1.0.0',revision:undefined,steps:item.steps.map(s=>({...s}))});}}><Plus className="size-3.5"/></Button>
    <Button size="icon-sm" variant="ghost" title="Pin/unpin" aria-label={'Pin or unpin '+item.name} disabled={p.busy||p.loading} onClick={()=>void p.onSave({...item,pinned:!item.pinned},item.id).catch(e=>toast.error(libraryError(e)))}><Pin className={'size-3.5 '+(item.pinned?'text-sky-600 dark:text-sky-400':'text-muted-foreground')}/></Button>
    <Button size="sm" variant={deleting===item.id?'destructive':'ghost'} title="Delete" aria-label={'Delete '+item.name} disabled={p.busy||p.loading} onClick={()=>void remove(item)}><Trash2 className="size-3.5"/>{deleting===item.id?'Confirm':''}</Button>
    {deleting===item.id&&<Button size="xs" variant="outline" onClick={()=>setDeleting(null)}>Cancel</Button>}
  </div>;
  return <Dialog open onOpenChange={open=>{if(!open&&!p.busy){if(draft)setFormError('Unsaved changes. Save or use Cancel to discard your edits.');else p.onClose();}}}>
    <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
      <DialogHeader className="pr-6"><DialogTitle className="flex items-center gap-2 text-sky-700 dark:text-sky-300"><ItemIcon icon={p.kind==='software'?'package':p.kind==='shortcut'?'keyboard':'terminal'}/>{TITLES[p.kind]}</DialogTitle>
        <DialogDescription>{p.kind==='software'?'Create reusable, versioned Bash scripts or ordered installation steps. Run only from a compatible live shell.':'Manage saved items, pin favourites to the workspace, and confirm before sending them.'}</DialogDescription></DialogHeader>
      {p.error&&<div className="flex items-center justify-between gap-2 rounded-md border border-red-500/30 bg-red-500/5 p-2 text-xs text-red-600 dark:text-red-400">{p.error}<Button size="sm" variant="outline" onClick={p.onReload}><RefreshCw className="size-3.5"/> Retry</Button></div>}
      {draft ? <form className="space-y-3" onSubmit={e=>{e.preventDefault();void save();}}>
        <div className="flex items-center justify-between"><Button type="button" size="sm" variant="ghost" disabled={p.busy} onClick={()=>setDraft(null)}><ArrowLeft className="size-4"/> Back</Button><span className="text-xs font-medium">{editId?'Edit item':'New item'}</span></div>
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="text-xs">Name<input className={field} value={draft.name} maxLength={120} required onChange={e=>patch({name:e.target.value})}/></label>
          <label className="text-xs">Category<input className={field} value={draft.category} maxLength={80} placeholder="Database, Network…" onChange={e=>patch({category:e.target.value})}/></label>
          <label className="text-xs">Version<input className={field} value={draft.version} maxLength={50} required onChange={e=>patch({version:e.target.value})}/></label>
          <label className="text-xs">Icon<select className={field} value={draft.icon} onChange={e=>patch({icon:e.target.value})}>{Object.keys(ICONS).map(icon=><option key={icon}>{icon}</option>)}</select></label>
          <label className="text-xs sm:col-span-2">Description<input className={field} value={draft.description} maxLength={1000} onChange={e=>patch({description:e.target.value})}/></label>
        </div>
        <div className="flex items-center gap-2 text-xs"><label className="flex items-center gap-1.5"><input type="checkbox" checked={draft.pinned} onChange={e=>patch({pinned:e.target.checked})}/> Pin to workspace</label>{editId&&<span className="text-muted-foreground">An unchanged version increments its patch number on save.</span>}</div>
        {p.kind==='software'&&<div className="flex gap-1">
          <Button type="button" size="sm" variant={draft.mode==='plain'?'secondary':'outline'} onClick={()=>patch({mode:'plain'})}><Code className="size-3.5"/> Plain script</Button>
          <Button type="button" size="sm" variant={draft.mode==='steps'?'secondary':'outline'} onClick={()=>patch({mode:'steps',steps:draft.steps.length?draft.steps:[{title:'Install',script:draft.content}]})}><Workflow className="size-3.5"/> Steps</Button>
        </div>}
        {p.kind==='software'&&draft.mode==='steps'?<div className="space-y-2">
          {draft.steps.map((s,index)=><div key={index} className="rounded-md border bg-muted/20 p-2 space-y-2">
            <div className="flex items-center gap-1"><span className="text-xs font-bold text-sky-600">{index+1}</span><input aria-label={'Step '+(index+1)+' title'} className={field} value={s.title} maxLength={120} onChange={e=>patch({steps:draft.steps.map((v,i)=>i===index?{...v,title:e.target.value}:v)})}/>
              <Button type="button" size="icon-sm" variant="ghost" title="Move up" aria-label="Move step up" disabled={index===0} onClick={()=>move(index,-1)}><ArrowUp className="size-4"/></Button>
              <Button type="button" size="icon-sm" variant="ghost" title="Move down" aria-label="Move step down" disabled={index===draft.steps.length-1} onClick={()=>move(index,1)}><ArrowDown className="size-4"/></Button>
              <Button type="button" size="icon-sm" variant="ghost" title="Remove step" aria-label="Remove step" onClick={()=>patch({steps:draft.steps.filter((_,i)=>i!==index)})}><Trash2 className="size-4 text-red-500"/></Button>
            </div><textarea className={area} rows={4} aria-label={'Step '+(index+1)+' script'} maxLength={24000} value={s.script} onChange={e=>patch({steps:draft.steps.map((v,i)=>i===index?{...v,script:e.target.value}:v)})}/>
          </div>)}
          <Button type="button" size="sm" variant="outline" disabled={draft.steps.length>=30} onClick={()=>patch({steps:[...draft.steps,{title:'Step '+(draft.steps.length+1),script:''}]})}><Plus className="size-4"/> Add step</Button>
        </div>:<label className="block text-xs">{p.kind==='shortcut'?'Key combination (e.g. Ctrl+C, Alt+X, F5, Shift+Tab)':p.kind==='command'?'Shell command':'Bash script'}
          {p.kind==='shortcut'?<input className={field} value={draft.content} maxLength={80} onChange={e=>patch({content:e.target.value})} required/>:
          <textarea className={area} rows={p.kind==='software'?10:3} value={draft.content} maxLength={24000} onChange={e=>patch({content:e.target.value})} required/>}</label>}
        {formError&&<p role="alert" className="text-xs text-red-600 dark:text-red-400">{formError}</p>}
        <div className="flex items-center justify-end gap-2"><Button type="button" variant="outline" disabled={p.busy} onClick={()=>setDraft(null)}>Cancel</Button><Button type="submit" disabled={p.busy||p.loading||!!p.error}><Check className="size-4"/> {p.busy?'Saving…':'Save to database'}</Button></div>
      </form>:viewed&&viewed.kind==='software'?<div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><Button variant="ghost" size="sm" onClick={()=>setDetail(null)}><ArrowLeft className="size-4"/> Recipes</Button>{controls(viewed)}</div>
        <div className="rounded-lg border border-sky-500/20 bg-sky-500/5 p-3"><div className="flex items-center gap-2 font-semibold"><ItemIcon icon={viewed.icon}/>{viewed.name}<span className="text-xs text-sky-600 dark:text-sky-300">v{viewed.version}</span></div><p className="text-xs text-muted-foreground">{viewed.description}</p><p className="mt-1 text-[11px] text-muted-foreground">Created {date(viewed.createdAt)} · Updated {date(viewed.updatedAt)}</p></div>
        <Button disabled={!p.targetCount||p.busy} onClick={()=>p.onRun(viewed)}><Play className="size-4"/> Run {viewed.mode==='steps'?'all steps':'script'} ({p.targetCount} targets)</Button>
        {viewed.mode==='steps'?viewed.steps.map((s,index)=><div key={index} className="rounded-lg border p-2 space-y-1"><div className="flex justify-between items-center gap-2 text-xs font-medium"><span>{index+1}. {s.title}</span><Button size="sm" variant="outline" disabled={!p.targetCount||p.busy} onClick={()=>p.onRun(viewed,index)}><Play className="size-3.5"/> Run step</Button></div><pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2 text-xs">{s.script}</pre></div>):<pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-3 text-xs">{recipeSource(viewed)}</pre>}
      </div>:<>
        <div className="flex items-center gap-2"><div className="relative flex-1"><Search className="absolute left-2 top-2 size-4 text-muted-foreground"/><input aria-label="Search library" className={field+' pl-8'} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, category…"/></div><Button size="sm" variant="outline" title="Refresh library" aria-label="Refresh library" disabled={p.loading||p.busy} onClick={p.onReload}><RefreshCw className="size-3.5"/></Button><Button size="sm" disabled={p.loading||!!p.error||p.busy} onClick={()=>edit()}><Plus className="size-4"/> Add</Button></div>
        {p.loading?<p className="p-6 text-center text-muted-foreground">Loading saved items…</p>:list.length===0?<p className="p-6 text-center text-muted-foreground">No matching items. Add your own.</p>:<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {list.map(item=><article key={item.id} className="min-w-0 rounded-lg border p-2.5 space-y-2 hover:border-sky-500/50">
            <div className="flex items-start gap-2 min-w-0"><span className="grid size-8 shrink-0 place-items-center rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-300"><ItemIcon icon={item.icon}/></span><div className="flex-1 min-w-0"><h3 className="font-medium text-xs truncate" title={item.name}>{item.name}</h3><p className="text-[11px] truncate text-muted-foreground">{item.category||'General'} · v{item.version}</p></div></div>
            <p className="truncate text-xs text-muted-foreground" title={item.description||item.content}>{item.kind==='software'?(item.description|| (item.mode==='steps'?item.steps.length+' steps':'Plain script')):item.content}</p>
            {item.kind==='software'&&<p className="text-[10px] text-muted-foreground">Updated {date(item.updatedAt)}</p>}
            <div className="flex flex-wrap items-center justify-between gap-1">{item.kind==='software'?<Button size="xs" variant="outline" onClick={()=>setDetail(item.id)}>Open recipe</Button>:<Button size="xs" disabled={!p.targetCount||p.busy} onClick={()=>p.onRun(item)}><Play className="size-3"/> Run</Button>}{controls(item)}</div>
          </article>)}
        </div>}
      </>}
    </DialogContent>
  </Dialog>;
}
