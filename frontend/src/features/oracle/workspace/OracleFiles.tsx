import { authFetch } from '@/features/auth/api/authTransport';
import { useMemo, useRef, useState } from 'react';
import { Folder, File, Grid2X2, List, ArrowUp, RefreshCw, Upload, FolderPlus, FilePlus, Download, Eye, Pencil, Trash2, Copy, ArrowRightLeft, Shield, Home, ChevronRight, CheckSquare, Search, Archive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { request, url, withQuery, errorText, vmPath } from './api';
import { useRequest } from './useRequest';
import SshAccess, { WorkspaceError } from './SshAccess';
import { Stat, prettyBytes } from '../shared/components/OracleDashboard';

type Entry = {name:string;path:string;directory:boolean;symbolicLink:boolean;size:number;modified:number};
type Listing = {path:string;entries:Entry[]};
type Action = {type:'mkdir'|'touch'|'rename'|'delete'|'copy'|'move'|'chmod';entry?:Entry};
const join=(p:string,n:string)=>p.replace(/\/$/,'')+'/'+n;
const parent=(p:string)=>p.replace(/\/$/,'').split('/').slice(0,-1).join('/')||'/';
const bytes=prettyBytes;
const validName=(n:string)=>n.trim()&&!n.includes('/')&&!n.includes('\\')&&!['.','..'].includes(n);
type ItemResult={path:string;success:boolean;message:string};

export function FileExplorer({base,root='.',extra={},readOnly=false}:{base:string;root?:string;extra?:Record<string,string>;readOnly?:boolean}) {
  const [path,setPath]=useState(root);
  const [filter,setFilter]=useState('');
  const [sort,setSort]=useState('name');
  const [kind,setKind]=useState('all');
  const [page,setPage]=useState(0);
  const [chosen,setChosen]=useState<Set<string>>(new Set());
  const [location,setLocation]=useState<string|null>(null);
  const [failed,setFailed]=useState<ItemResult[]>([]);
  const [transfer,setTransfer]=useState(0);

  const [grid,setGrid]=useState(false);
  const [hidden,setHidden]=useState(false);
  const [busy,setBusy]=useState('');
  const [drag,setDrag]=useState(false);
  const [action,setAction]=useState<Action|null>(null);
  const [name,setName]=useState('');
  const [preview,setPreview]=useState<{name:string;content:string}|null>(null);
  const input=useRef<HTMLInputElement>(null);
  const state=useRequest<Listing>(withQuery(base,{...extra,path}));
  const actual=state.data?.path??path;
  const download=(entry:Entry)=>url(withQuery(base+'/download',{...extra,path:entry.path}));
  const rows=useMemo(()=> (state.data?.entries??[]).filter(x=>(hidden||!x.name.startsWith('.'))&&(kind==='all'||(kind==='folders'?x.directory:!x.directory))&&x.name.toLowerCase().includes(filter.toLowerCase())).sort((a,b)=>Number(b.directory)-Number(a.directory)||(sort==='size'?b.size-a.size:sort==='modified'?b.modified-a.modified:a.name.localeCompare(b.name))),[state.data,hidden,kind,filter,sort]);
  const visible=rows.slice(page*100,(page+1)*100);
  const selection=(state.data?.entries??[]).filter(e=>chosen.has(e.path));
  function navigateTo(next:string){if(busy||!next.trim())return;if(readOnly&&next!==root&&!next.startsWith(root==='/'?'/':root+'/'))return;setPath(next);setLocation(null);setPage(0);setChosen(new Set());setFailed([]);}
  function toggle(path:string){setChosen(old=>{const n=new Set(old);if(n.has(path))n.delete(path);else n.add(path);return n;});}
  async function bulkDelete(){
    if(readOnly||!selection.length||busy||!window.confirm(`Permanently delete ${selection.length} selected items? Non-empty directories will fail.`))return;
    setBusy('Deleting selection…');setFailed([]);
    const results:ItemResult[]=[];
    try{for(let i=0;i<selection.length;i+=50){const part=await request<ItemResult[]>(base+'/batch',{method:'POST',body:JSON.stringify(selection.slice(i,i+50).map(x=>({action:'delete',path:x.path})))});results.push(...part);}
      toast.success(`${results.filter(r=>r.success).length} removed`);}
    catch(e){toast.error(errorText(e));}finally{setFailed(results.filter(r=>!r.success));setChosen(new Set());setPage(0);state.refresh();setBusy('');}
  }
  function zipHref(){const params=new URLSearchParams();selection.forEach(e=>params.append('paths',e.path));return url(base+'/download-zip?'+params.toString());}
  const canZip=!readOnly&&selection.length>0&&selection.length<=20&&selection.every(x=>!x.directory&&!x.symbolicLink)&&selection.reduce((n,x)=>n+x.size,0)<=100*1024*1024&&zipHref().length<6000;
  function openAction(next:Action){setName(next.type==='chmod'?'640':next.type==='copy'?join(actual,'copy-'+next.entry?.name):next.type==='move'?next.entry?.path??'':next.entry?.name??'');setAction(next);}
  async function apply(e:React.FormEvent){
    e.preventDefault();if(!action||state.loading||busy)return;
    if(['mkdir','touch','rename'].includes(action.type)&&!validName(name)){toast.error('Enter a valid file name');return;}
    if(['copy','move'].includes(action.type)&&!name.startsWith('/')){toast.error('Enter an absolute destination path');return;}
    if(action.type==='chmod'&&!/^[0-7]{3}$/.test(name)){toast.error('Enter a three-digit octal permission');return;}
    setBusy('Working…');
    try{await request(base+'/operation',{method:'POST',body:JSON.stringify({action:action.type,path:action.entry?.path??join(actual,name),target:action.type==='rename'?join(actual,name):['copy','move','chmod'].includes(action.type)?name:undefined})});setAction(null);setChosen(new Set());setPage(0);state.refresh();}
    catch(e){toast.error(errorText(e));}finally{setBusy('');}
  }
  async function upload(files:FileList|null){
    if(readOnly||!files||busy||state.loading||!state.data)return;
    setFailed([]);setTransfer(0);
    const list=Array.from(files);const results:ItemResult[]=[];
    const batches:File[][]=[];let batch:File[]=[];let bytes=0;
    for(const f of list){
      if(f.size>100*1024*1024){results.push({path:f.name,success:false,message:'Exceeds 100 MiB'});continue;}
      if(batch.length===20||bytes+f.size>100*1024*1024){batches.push(batch);batch=[];bytes=0;}
      batch.push(f);bytes+=f.size;
    }
    if(batch.length)batches.push(batch);
    try{for(let i=0;i<batches.length;i++){
      const items=batches[i];setBusy(`Uploading batch ${i+1}/${batches.length} (${items.length} files)`);
      const body=new FormData();body.append('directory',actual);items.forEach(f=>body.append('files',f));
      try{results.push(...await request<ItemResult[]>(base+'/upload-batch',{method:'POST',body}));}
      catch(e){results.push(...items.map(f=>({path:f.name,success:false,message:errorText(e)})));}
      setTransfer(Math.round((i+1)*100/batches.length));
    }toast.success(`${results.filter(r=>r.success).length} files uploaded`);}
    finally{setBusy('');setFailed(results.filter(x=>!x.success));if(input.current)input.current.value='';state.refresh();}
  }
  async function showPreview(entry:Entry){
    if(entry.size>1024*1024){toast.error('Preview limit is 1 MiB');return;}
    setBusy('Loading preview…');
    try{
      const response=await authFetch(download(entry),{credentials:'same-origin'});
      if(!response.ok||!response.body)throw new Error('Unable to preview file');
      const reader=response.body.getReader();const chunks:Uint8Array[]=[];let total=0;
      try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>1024*1024)throw new Error('Preview limit exceeded');chunks.push(value);}}finally{await reader.cancel().catch(()=>undefined);}
      const b=new Uint8Array(total);let offset=0;for(const chunk of chunks){b.set(chunk,offset);offset+=chunk.length;}
      if(b.includes(0))throw new Error('Binary file; use Download');
      setPreview({name:entry.name,content:new TextDecoder().decode(b)});
    }catch(e){toast.error(errorText(e));}finally{setBusy('');}
  }
  function controls(entry:Entry){return <div className="flex shrink-0 items-center gap-0.5">
    {!entry.directory&&<><Button size="icon-xs" variant="ghost" aria-label={'Preview '+entry.name} disabled={!!busy} onClick={()=>void showPreview(entry)}><Eye className="size-3.5"/></Button>
      <Button size="icon-xs" variant="ghost" asChild><a href={download(entry)} download aria-label={'Download '+entry.name}><Download className="size-3.5"/></a></Button></>}
    {!readOnly&&<>{!entry.directory&&!entry.symbolicLink&&<Button size="icon-xs" variant="ghost" aria-label={'Copy '+entry.name} disabled={!!busy||state.loading} onClick={()=>openAction({type:'copy',entry})}><Copy className="size-3.5"/></Button>}<Button size="icon-xs" variant="ghost" aria-label={'Move '+entry.name} disabled={!!busy||state.loading} onClick={()=>openAction({type:'move',entry})}><ArrowRightLeft className="size-3.5"/></Button>{!entry.symbolicLink&&<Button size="icon-xs" variant="ghost" aria-label={'Permissions '+entry.name} disabled={!!busy||state.loading} onClick={()=>openAction({type:'chmod',entry})}><Shield className="size-3.5"/></Button>}<Button size="icon-xs" variant="ghost" aria-label={'Rename '+entry.name} disabled={!!busy||state.loading} onClick={()=>openAction({type:'rename',entry})}><Pencil className="size-3.5"/></Button><Button size="icon-xs" variant="ghost" aria-label={'Delete '+entry.name} disabled={!!busy||state.loading} onClick={()=>openAction({type:'delete',entry})}><Trash2 className="size-3.5 text-destructive"/></Button></>}
  </div>}
  return <div className="space-y-3"><div className="grid gap-2 sm:grid-cols-3"><Stat icon={Folder} label="Folders" value={state.data?state.data.entries.filter(x=>x.directory).length:'—'} tone="amber"/><Stat icon={File} label="Files" value={state.data?state.data.entries.filter(x=>!x.directory).length:'—'}/><Stat icon={CheckSquare} label="Selected" value={selection.length} detail={bytes(selection.reduce((n,x)=>n+(x.directory?0:x.size),0))} tone="green"/></div><section className={`min-w-0 rounded-lg border ${drag?'border-primary bg-muted/40':''}`} onDragOver={e=>{if(!readOnly){e.preventDefault();setDrag(true);}}} onDragLeave={()=>setDrag(false)} onDrop={e=>{if(!readOnly){e.preventDefault();setDrag(false);void upload(e.dataTransfer.files);}}}>
    <div className="flex flex-wrap items-center gap-1 border-b p-2">
      <Button size="icon-sm" variant="ghost" aria-label="Home" disabled={!!busy} onClick={()=>navigateTo(root)}><Home className="size-4"/></Button><Button size="icon-sm" variant="ghost" aria-label="Parent folder" disabled={actual===root||actual==='/'||!state.data||!!busy} onClick={()=>navigateTo(parent(actual))}><ArrowUp className="size-4"/></Button>
      <div className="min-w-0 flex-1"><form className="flex items-center gap-1" onSubmit={e=>{e.preventDefault();navigateTo(location??actual);}}><Input aria-label="Remote path" className="h-8 font-mono text-xs" value={location??actual} onChange={e=>setLocation(e.target.value)} disabled={!!busy}/><Button size="icon-sm" variant="ghost" aria-label="Go to path" type="submit" disabled={!!busy}><ChevronRight className="size-4"/></Button></form><div className="flex flex-wrap items-center gap-0.5 text-[10px] text-muted-foreground">{actual.split('/').filter(Boolean).map((part,i,segments)=>{const dest='/'+segments.slice(0,i+1).join('/');return (!readOnly||dest===root||dest.startsWith(root==='/'?'/':root+'/'))?<Button key={dest} size="xs" variant="ghost" onClick={()=>navigateTo(dest)}>{part} /</Button>:null;})}</div></div>
      <Button size="icon-sm" variant="ghost" aria-label="Refresh" disabled={state.loading} onClick={state.refresh}><RefreshCw className={`size-4 ${state.loading?'animate-spin':''}`}/></Button>
      <Button size="icon-sm" variant={grid?'secondary':'ghost'} aria-label="Grid view" onClick={()=>setGrid(true)}><Grid2X2 className="size-4"/></Button><Button size="icon-sm" variant={!grid?'secondary':'ghost'} aria-label="List view" onClick={()=>setGrid(false)}><List className="size-4"/></Button>
    </div>
    <div className="flex flex-wrap items-center gap-2 border-b p-2">
      <Input className="h-7 max-w-52" value={filter} placeholder="Filter files…" onChange={e=>{setFilter(e.target.value);setPage(0);}}/>
      <Search className="size-4 text-sky-500"/><select className="oracle-select max-w-32" aria-label="File type" value={kind} onChange={e=>{setKind(e.target.value);setPage(0);}}><option value="all">All items</option><option value="folders">Folders</option><option value="files">Files</option></select><select className="oracle-select max-w-36" aria-label="Sort files" value={sort} onChange={e=>{setSort(e.target.value);setPage(0);}}><option value="name">Name A–Z</option><option value="size">Largest first</option><option value="modified">Newest first</option></select><label className="mr-auto flex items-center gap-1 text-xs"><input type="checkbox" checked={hidden} onChange={e=>{setHidden(e.target.checked);setPage(0);}}/>Hidden files</label>
      {!readOnly&&<><input ref={input} multiple hidden type="file" onChange={e=>void upload(e.target.files)}/>
      <Button size="sm" variant="outline" disabled={!!busy||state.loading||!state.data} onClick={()=>input.current?.click()}><Upload className="size-3.5"/>Upload</Button>
      <Button size="sm" variant="outline" disabled={!!busy||state.loading||!state.data} onClick={()=>openAction({type:'mkdir'})}><FolderPlus className="size-3.5"/>Folder</Button>
      <Button size="sm" variant="outline" disabled={!!busy||state.loading||!state.data} onClick={()=>openAction({type:'touch'})}><FilePlus className="size-3.5"/>File</Button></>}
    </div>
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2 text-xs"><label className="flex items-center gap-2"><input type="checkbox" checked={visible.length>0&&visible.every(x=>chosen.has(x.path))} onChange={e=>{const checked=e.target.checked;setChosen(old=>{const n=new Set(old);visible.forEach(x=>checked?n.add(x.path):n.delete(x.path));return n;});}}/>Select page</label><Button size="xs" variant="ghost" disabled={!selection.length} onClick={()=>setChosen(new Set())}>Clear selection</Button><span className="mr-auto">{selection.length} selected</span>{!readOnly&&<><Button size="sm" variant="outline" disabled={!canZip||!!busy} asChild={canZip&&!busy}>{canZip&&!busy?<a href={zipHref()} download><Archive className="size-4"/>ZIP</a>:<span><Archive className="size-4"/>ZIP</span>}</Button><Button size="sm" variant="outline" disabled={!selection.length||!!busy} onClick={()=>void bulkDelete()}><Trash2 className="size-4 text-destructive"/>Delete selected</Button></>}</div>
    {busy&&<div className="px-3 py-2 text-xs bg-muted/30"><p>{busy}</p>{busy.startsWith('Uploading')&&<progress className="w-full h-2" max={100} value={transfer}/>}</div>}
    {!!failed.length&&<div className="p-3 text-xs border-b border-destructive/30"><p className="font-medium text-destructive">{failed.length} operation(s) failed</p><ul className="max-h-32 overflow-auto">{failed.map((f,i)=><li key={i} className="break-all">{f.path}: {f.message}</li>)}</ul></div>}
    {state.error&&<div className="p-2"><WorkspaceError message={state.error} retry={state.refresh}/></div>}
    {state.loading&&!state.data&&<p className="p-4 text-sm text-muted-foreground">Loading directory…</p>}
    {!state.loading&&!state.error&&!rows.length&&<p className="p-4 text-sm text-muted-foreground">No matching files.</p>}
    <div className={grid?'grid grid-cols-2 gap-2 p-2 md:grid-cols-3 xl:grid-cols-4':'divide-y'}>
      {visible.map(entry=><div key={entry.path} className={grid?'min-w-0 flex flex-wrap items-center gap-2 rounded border p-2':'flex min-w-0 items-center gap-3 px-3 py-1.5'}>
        <input type="checkbox" aria-label={'Select '+entry.name} checked={chosen.has(entry.path)} onChange={()=>toggle(entry.path)} disabled={!!busy}/><button type="button" disabled={!entry.directory||!!busy} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm disabled:cursor-default" onClick={()=>navigateTo(entry.path)}>{entry.directory?<Folder className="size-4 shrink-0 text-amber-500"/>:<File className="size-4 shrink-0 text-sky-500"/>}<span title={entry.name} className="truncate">{entry.name}{entry.symbolicLink?' ↗':''}</span></button>
        <span className="text-xs text-muted-foreground">{entry.directory?'Folder':bytes(entry.size)}</span>{!grid&&<span className="hidden text-xs text-muted-foreground md:block">{new Date(entry.modified*1000).toLocaleString()}</span>}{controls(entry)}
      </div>)}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs"><span>Page {page+1} / {Math.max(1,Math.ceil(rows.length/100))}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</Button><Button size="sm" variant="outline" disabled={(page+1)*100>=rows.length} onClick={()=>setPage(p=>p+1)}>Next</Button></div></div>
    <footer className="border-t px-3 py-2 text-xs text-muted-foreground">{busy||`${rows.length} of ${state.data?.entries.length??0} entries`}{readOnly?' · Read-only volume view':''}</footer>
    {action&&<Dialog open onOpenChange={open=>{if(!open&&!busy)setAction(null);}}><DialogContent><DialogHeader><DialogTitle>{action.type==='delete'?'Delete item':action.type==='rename'?'Rename item':action.type==='mkdir'?'New folder':action.type==='copy'?'Copy file':action.type==='move'?'Move item':action.type==='chmod'?'Change permissions':'New file'}</DialogTitle><DialogDescription>{action.type==='delete'?`Permanently delete ${action.entry?.name}? Directories must be empty.`:action.type==='move'||action.type==='copy'?'Enter an absolute destination path. Existing files will not be overwritten.':action.type==='chmod'?'Enter a three-digit octal mode (for example 640).':'Enter a name in the current directory.'}</DialogDescription></DialogHeader><form className="space-y-3" onSubmit={apply}>{action.type!=='delete'&&<Input autoFocus value={name} onChange={e=>setName(e.target.value)} required/>}<DialogFooter><Button type="button" variant="outline" onClick={()=>setAction(null)} disabled={!!busy}>Cancel</Button><Button variant={action.type==='delete'?'destructive':'default'} disabled={!!busy}>{busy?'Working…':'Confirm'}</Button></DialogFooter></form></DialogContent></Dialog>}
    {preview&&<Dialog open onOpenChange={open=>{if(!open)setPreview(null);}}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>{preview.name}</DialogTitle><DialogDescription>Read-only text preview</DialogDescription></DialogHeader><pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-all rounded border bg-muted/20 p-3 text-xs">{preview.content}</pre></DialogContent></Dialog>}
  </section></div>;
}
export default function OracleFiles(props:{tenancyId:string;instanceId:string}) {
  return <SshAccess {...props}><FileExplorer key={props.instanceId} base={vmPath(props.tenancyId,props.instanceId)+'/files'}/></SshAccess>;
}
