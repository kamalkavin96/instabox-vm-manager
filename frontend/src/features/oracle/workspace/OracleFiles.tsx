import { useRef, useState } from 'react';
import { Folder, File, Grid2X2, List, ArrowUp, RefreshCw, Upload, FolderPlus, FilePlus, Download, Eye, Pencil, Trash2, Copy, ArrowRightLeft, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { request, url, withQuery, errorText, vmPath } from './api';
import { useRequest } from './useRequest';
import SshAccess, { WorkspaceError } from './SshAccess';

type Entry = {name:string;path:string;directory:boolean;symbolicLink:boolean;size:number;modified:number};
type Listing = {path:string;entries:Entry[]};
type Action = {type:'mkdir'|'touch'|'rename'|'delete'|'copy'|'move'|'chmod';entry?:Entry};
const join=(p:string,n:string)=>p.replace(/\/$/,'')+'/'+n;
const parent=(p:string)=>p.replace(/\/$/,'').split('/').slice(0,-1).join('/')||'/';
const bytes=(n:number)=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KiB`:`${(n/1048576).toFixed(1)} MiB`;
const validName=(n:string)=>n.trim()&&!n.includes('/')&&!['.','..'].includes(n);

export function FileExplorer({base,root='.',extra={},readOnly=false}:{base:string;root?:string;extra?:Record<string,string>;readOnly?:boolean}) {
  const [path,setPath]=useState(root);
  const [filter,setFilter]=useState('');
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
  const rows=(state.data?.entries??[]).filter(x=>(hidden||!x.name.startsWith('.'))&&x.name.toLowerCase().includes(filter.toLowerCase()));
  function openAction(next:Action){setName(next.type==='chmod'?'640':next.type==='copy'?join(actual,'copy-'+next.entry?.name):next.type==='move'?next.entry?.path??'':next.entry?.name??'');setAction(next);}
  async function apply(e:React.FormEvent){
    e.preventDefault();if(!action)return;
    if(['mkdir','touch','rename'].includes(action.type)&&!validName(name)){toast.error('Enter a valid file name');return;}
    if(['copy','move'].includes(action.type)&&!name.startsWith('/')){toast.error('Enter an absolute destination path');return;}
    if(action.type==='chmod'&&!/^[0-7]{3}$/.test(name)){toast.error('Enter a three-digit octal permission');return;}
    setBusy('Working…');
    try{await request(base+'/operation',{method:'POST',body:JSON.stringify({action:action.type,path:action.entry?.path??join(actual,name),target:action.type==='rename'?join(actual,name):['copy','move','chmod'].includes(action.type)?name:undefined})});setAction(null);state.refresh();}
    catch(e){toast.error(errorText(e));}finally{setBusy('');}
  }
  async function upload(files:FileList|null){
    if(readOnly||!files||busy)return;
    const list=Array.from(files);
    for(let i=0;i<list.length;i++){
      const f=list[i];setBusy(`Uploading ${i+1}/${list.length}: ${f.name}`);
      if(f.size>100*1024*1024){toast.error(f.name+' exceeds 100 MiB');continue;}
      const body=new FormData();body.append('path',join(actual,f.name));body.append('file',f);
      try{await request(base+'/upload',{method:'POST',body});}catch(e){toast.error(f.name+': '+errorText(e));}
    }
    setBusy('');if(input.current)input.current.value='';state.refresh();
  }
  async function showPreview(entry:Entry){
    if(entry.size>1024*1024){toast.error('Preview limit is 1 MiB');return;}
    setBusy('Loading preview…');
    try{
      const response=await fetch(download(entry),{credentials:'same-origin'});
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
    {!readOnly&&<>{!entry.directory&&!entry.symbolicLink&&<Button size="icon-xs" variant="ghost" aria-label={'Copy '+entry.name} disabled={!!busy} onClick={()=>openAction({type:'copy',entry})}><Copy className="size-3.5"/></Button>}<Button size="icon-xs" variant="ghost" aria-label={'Move '+entry.name} disabled={!!busy} onClick={()=>openAction({type:'move',entry})}><ArrowRightLeft className="size-3.5"/></Button>{!entry.symbolicLink&&<Button size="icon-xs" variant="ghost" aria-label={'Permissions '+entry.name} disabled={!!busy} onClick={()=>openAction({type:'chmod',entry})}><Shield className="size-3.5"/></Button>}<Button size="icon-xs" variant="ghost" aria-label={'Rename '+entry.name} disabled={!!busy} onClick={()=>openAction({type:'rename',entry})}><Pencil className="size-3.5"/></Button><Button size="icon-xs" variant="ghost" aria-label={'Delete '+entry.name} disabled={!!busy} onClick={()=>openAction({type:'delete',entry})}><Trash2 className="size-3.5 text-destructive"/></Button></>}
  </div>}
  return <section className={`min-w-0 rounded-lg border ${drag?'border-primary bg-muted/40':''}`} onDragOver={e=>{if(!readOnly){e.preventDefault();setDrag(true);}}} onDragLeave={()=>setDrag(false)} onDrop={e=>{if(!readOnly){e.preventDefault();setDrag(false);void upload(e.dataTransfer.files);}}}>
    <div className="flex flex-wrap items-center gap-1 border-b p-2">
      <Button size="icon-sm" variant="ghost" aria-label="Parent folder" disabled={actual===root||actual==='/'||!state.data||!!busy} onClick={()=>setPath(parent(actual))}><ArrowUp className="size-4"/></Button>
      <div className="min-w-0 flex-1"><code className="break-all text-xs">{actual}</code><div className="flex flex-wrap items-center gap-0.5 text-[10px] text-muted-foreground">{actual.split('/').filter(Boolean).map((part,i,segments)=>{const dest='/'+segments.slice(0,i+1).join('/');return (!readOnly||dest===root||dest.startsWith(root==='/'?'/':root+'/'))?<Button key={dest} size="xs" variant="ghost" onClick={()=>setPath(dest)}>{part} /</Button>:null;})}</div></div>
      <Button size="icon-sm" variant="ghost" aria-label="Refresh" disabled={state.loading} onClick={state.refresh}><RefreshCw className={`size-4 ${state.loading?'animate-spin':''}`}/></Button>
      <Button size="icon-sm" variant={grid?'secondary':'ghost'} aria-label="Grid view" onClick={()=>setGrid(true)}><Grid2X2 className="size-4"/></Button><Button size="icon-sm" variant={!grid?'secondary':'ghost'} aria-label="List view" onClick={()=>setGrid(false)}><List className="size-4"/></Button>
    </div>
    <div className="flex flex-wrap items-center gap-2 border-b p-2">
      <Input className="h-7 max-w-52" value={filter} placeholder="Filter files…" onChange={e=>setFilter(e.target.value)}/>
      <label className="mr-auto flex items-center gap-1 text-xs"><input type="checkbox" checked={hidden} onChange={e=>setHidden(e.target.checked)}/>Hidden files</label>
      {!readOnly&&<><input ref={input} multiple hidden type="file" onChange={e=>void upload(e.target.files)}/>
      <Button size="sm" variant="outline" disabled={!!busy||!state.data} onClick={()=>input.current?.click()}><Upload className="size-3.5"/>Upload</Button>
      <Button size="sm" variant="outline" disabled={!!busy||!state.data} onClick={()=>openAction({type:'mkdir'})}><FolderPlus className="size-3.5"/>Folder</Button>
      <Button size="sm" variant="outline" disabled={!!busy||!state.data} onClick={()=>openAction({type:'touch'})}><FilePlus className="size-3.5"/>File</Button></>}
    </div>
    {state.error&&<div className="p-2"><WorkspaceError message={state.error} retry={state.refresh}/></div>}
    {state.loading&&!state.data&&<p className="p-4 text-sm text-muted-foreground">Loading directory…</p>}
    {!state.loading&&!state.error&&!rows.length&&<p className="p-4 text-sm text-muted-foreground">No matching files.</p>}
    <div className={grid?'grid grid-cols-2 gap-2 p-2 md:grid-cols-3 xl:grid-cols-4':'divide-y'}>
      {rows.map(entry=><div key={entry.path} className={grid?'min-w-0 space-y-2 rounded border p-2':'flex min-w-0 items-center gap-3 px-3 py-1.5'}>
        <button type="button" disabled={!entry.directory||!!busy} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm disabled:cursor-default" onClick={()=>setPath(entry.path)}>{entry.directory?<Folder className="size-4 shrink-0 text-muted-foreground"/>:<File className="size-4 shrink-0 text-muted-foreground"/>}<span title={entry.name} className="truncate">{entry.name}{entry.symbolicLink?' ↗':''}</span></button>
        <span className="text-xs text-muted-foreground">{entry.directory?'Folder':bytes(entry.size)}</span>{!grid&&<span className="hidden text-xs text-muted-foreground md:block">{new Date(entry.modified*1000).toLocaleString()}</span>}{controls(entry)}
      </div>)}
    </div>
    <footer className="border-t px-3 py-2 text-xs text-muted-foreground">{busy||`${rows.length} of ${state.data?.entries.length??0} entries`}{readOnly?' · Read-only volume view':''}</footer>
    {action&&<Dialog open onOpenChange={open=>{if(!open&&!busy)setAction(null);}}><DialogContent><DialogHeader><DialogTitle>{action.type==='delete'?'Delete item':action.type==='rename'?'Rename item':action.type==='mkdir'?'New folder':action.type==='copy'?'Copy file':action.type==='move'?'Move item':action.type==='chmod'?'Change permissions':'New file'}</DialogTitle><DialogDescription>{action.type==='delete'?`Permanently delete ${action.entry?.name}? Directories must be empty.`:action.type==='move'||action.type==='copy'?'Enter an absolute destination path. Existing files will not be overwritten.':action.type==='chmod'?'Enter a three-digit octal mode (for example 640).':'Enter a name in the current directory.'}</DialogDescription></DialogHeader><form className="space-y-3" onSubmit={apply}>{action.type!=='delete'&&<Input autoFocus value={name} onChange={e=>setName(e.target.value)} required/>}<DialogFooter><Button type="button" variant="outline" onClick={()=>setAction(null)} disabled={!!busy}>Cancel</Button><Button variant={action.type==='delete'?'destructive':'default'} disabled={!!busy}>{busy?'Working…':'Confirm'}</Button></DialogFooter></form></DialogContent></Dialog>}
    {preview&&<Dialog open onOpenChange={open=>{if(!open)setPreview(null);}}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>{preview.name}</DialogTitle><DialogDescription>Read-only text preview</DialogDescription></DialogHeader><pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-all rounded border bg-muted/20 p-3 text-xs">{preview.content}</pre></DialogContent></Dialog>}
  </section>;
}
export default function OracleFiles(props:{tenancyId:string;instanceId:string}) {
  return <SshAccess {...props}><FileExplorer key={props.instanceId} base={vmPath(props.tenancyId,props.instanceId)+'/files'}/></SshAccess>;
}
