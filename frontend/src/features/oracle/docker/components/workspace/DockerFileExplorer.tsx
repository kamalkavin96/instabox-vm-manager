import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { Copy, Download, FilePlus, FolderOpen, FolderPlus, Grid2X2, Info, List, Pencil, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu';
import { toast } from 'sonner';
import { listDockerFiles, operateDockerFile, readDockerFile, writeDockerFile } from '../../services/dockerWorkspaceApi';
import type { DockerFileTarget, DockerFileEntry, DockerFileListing } from '../../services/dockerWorkspaceApi';
import { getDockerError } from '../../utils/docker.utils';
import FileManagerBreadcrumb from '@/features/instabox/filemanager/components/FileManagerBreadcrumb';
import FileManagerButton from '@/features/instabox/filemanager/components/FileManagerButton';
import FileListView from '@/features/instabox/filemanager/components/views/FileListView';
import FileGridView from '@/features/instabox/filemanager/components/views/FileGridView';
import { formatFileDate, formatFileSize, getBreadcrumbs, getExtension, saveFileBlob, sortFiles } from '@/features/instabox/filemanager/utils/fileManager.utils';
import type { FileEntry, FileSortField, FileSortDirection } from '@/features/instabox/filemanager/types/fileManager.types';
import DockerFileEditor from './DockerFileEditor';

type Mutation = { action:'mkdir'|'newfile'|'rename'|'delete'; entries:FileEntry[]; name:string };
const join=(p:string,n:string)=>(p==='/'?'':p)+'/'+n;
const parent=(p:string)=>p.slice(0,p.lastIndexOf('/'))||'/';
const types={dir:'DIRECTORY',file:'FILE',link:'SYMBOLIC_LINK',other:'OTHER'} as const;
function adapt(path:string,entry:DockerFileEntry):FileEntry {
  const date=new Date(entry.modifiedEpochSeconds*1000);
  return {name:entry.name,path:join(path,entry.name),type:types[entry.type]??'OTHER',size:entry.size,extension:getExtension(entry.name),modifiedAt:Number.isNaN(date.getTime())?null:date.toISOString(),accessedAt:null,permissions:entry.mode,permissionText:entry.mode,uid:-1,gid:-1,hidden:entry.name.startsWith('.'),symbolicLink:entry.type==='link'};
}

export default function DockerFileExplorer({target,initialPath='/',onDirtyChange,fullscreen=false,onToggleFullscreen}:{target:DockerFileTarget;initialPath?:string;onDirtyChange?:(dirty:boolean)=>void;fullscreen?:boolean;onToggleFullscreen?:()=>void}){
  const {tenancyId,machineId,kind,id}=target;
  const [history,setHistory]=useState({paths:[initialPath],index:0});
  const path=history.paths[history.index];
  const [listing,setListing]=useState<DockerFileListing|null>(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [search,setSearch]=useState(''),[version,setVersion]=useState(0),[edit,setEdit]=useState<string|null>(null);
  const [mutation,setMutation]=useState<Mutation|null>(null),[overwrite,setOverwrite]=useState(false);
  const [grid,setGrid]=useState(false),[sortField,setSortField]=useState<FileSortField>('name'),[sortDirection,setSortDirection]=useState<FileSortDirection>('asc');
  const [selected,setSelected]=useState<Set<string>>(new Set()),[properties,setProperties]=useState<FileEntry|null>(null);
  const input=useRef<HTMLInputElement>(null),inFlight=useRef(false),anchor=useRef<string|null>(null);
  const reportDirty=useCallback((value:boolean)=>onDirtyChange?.(value),[onDirtyChange]);
  const refresh=()=>setVersion(n=>n+1);
  const current=listing?.path===path&&!loading;
  const disabled=!current||busy;
  useEffect(()=>{
    const c=new AbortController();setLoading(true);setError('');setListing(null);setSelected(new Set());anchor.current=null;
    listDockerFiles({tenancyId,machineId,kind,id},path,c.signal).then(value=>{if(!c.signal.aborted){setListing(value);if(value.path!==path)setHistory(h=>({...h,paths:h.paths.map((p,i)=>i===h.index?value.path:p)}));}})
      .catch(e=>{if(!c.signal.aborted)setError(getDockerError(e,'Unable to open directory.'));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});
    return()=>c.abort();
  },[tenancyId,machineId,kind,id,path,version]);
  const entries=useMemo(()=>current&&listing?listing.entries.map(e=>adapt(path,e)):[],[listing,path,current]);
  const visible=useMemo(()=>sortFiles(entries.filter(e=>e.name.toLowerCase().includes(search.toLowerCase())),sortField,sortDirection),[entries,search,sortField,sortDirection]);
  const chosen=visible.filter(e=>selected.has(e.path));
  const allSelected=visible.length>0&&chosen.length===visible.length;
  function resetNav(){setSearch('');setMutation(null);setProperties(null);setSelected(new Set());anchor.current=null;}
  function navigate(next:string){
    if(inFlight.current)return;
    if(!next.startsWith('/')||next.split('/').includes('..')||next.includes('\0')){setError('Use an absolute path without parent traversal.');return;}
    const normalized='/'+next.split('/').filter(s=>s&&s!=='.').join('/');
    if(normalized===path)return;
    resetNav();setHistory(h=>({paths:[...h.paths.slice(0,h.index+1),normalized],index:h.index+1}));
  }
  function move(delta:number){if(inFlight.current)return;resetNav();setHistory(h=>({...h,index:Math.max(0,Math.min(h.paths.length-1,h.index+delta))}));}
  function toggle(p:string){if(disabled)return;setSelected(old=>{const next=new Set(old);if(next.has(p))next.delete(p);else next.add(p);return next;});anchor.current=p;}
  function select(entry:FileEntry,event:MouseEvent){
    if(disabled)return;
    if(event.shiftKey&&anchor.current){const a=visible.findIndex(e=>e.path===anchor.current),b=visible.findIndex(e=>e.path===entry.path);if(a>=0&&b>=0){setSelected(new Set(visible.slice(Math.min(a,b),Math.max(a,b)+1).map(e=>e.path)));return;}}
    if(event.ctrlKey||event.metaKey){toggle(entry.path);return;}
    setSelected(new Set([entry.path]));anchor.current=entry.path;
  }
  function open(entry:FileEntry){if(disabled)return;if(entry.type==='DIRECTORY')navigate(entry.path);else if(entry.type==='FILE')setEdit(entry.path);else toast.info('Symbolic links and special files cannot be opened here.');}
  async function task(action:()=>Promise<void>){
    if(inFlight.current)return;
    inFlight.current=true;setBusy(true);setError('');
    try{await action();}catch(e){setError(getDockerError(e,'Docker file operation failed.'));}finally{inFlight.current=false;setBusy(false);}
  }
  function download(files:FileEntry[]){if(disabled)return;void task(async()=>{let succeeded=0;const errors:string[]=[];for(const file of files){try{saveFileBlob(new Blob([await readDockerFile(target,file.path)]),file.name);succeeded++;}catch(e){errors.push(file.name+': '+getDockerError(e));}}if(succeeded)toast.success(succeeded+' file(s) downloaded');if(errors.length)setError(errors.join(' · '));});}
  function submitOperation(){
    if(!mutation||disabled)return;const op=mutation;
    if(op.action!=='delete'&&(!op.name.trim()||op.name.includes('/')||op.name.includes('\0')||op.name==='.'||op.name==='..')){setError('Enter a valid single file or folder name.');return;}
    void task(async()=>{
      let count=0;const errors:string[]=[];
      try{
        if(op.action==='delete'){for(const entry of op.entries){try{await operateDockerFile(target,{action:'delete',path:entry.path,confirmed:true});count++;}catch(e){errors.push(entry.name+': '+getDockerError(e));}}}
        else if(op.action==='newfile'){await writeDockerFile(target,join(path,op.name),new Blob([]),false);count++;}
        else if(op.action==='mkdir'){await operateDockerFile(target,{action:'mkdir',path:join(path,op.name)});count++;}
        else{await operateDockerFile(target,{action:'rename',path:op.entries[0].path,destination:join(path,op.name)});count++;}
        setMutation(null);if(count)toast.success(count+' file operation(s) completed');
      }finally{if(count)refresh();if(errors.length)toast.error(errors.join(' · '));}
    });
  }
  function upload(files:FileList|null){
    const values=Array.from(files??[]);if(input.current)input.current.value='';if(!values.length||disabled)return;
    if(overwrite&&!window.confirm('Replace existing regular files with selected uploads?'))return;
    void task(async()=>{let count=0;const errors:string[]=[];for(const file of values){try{await writeDockerFile(target,join(path,file.name),file,overwrite);count++;}catch(e){errors.push(file.name+': '+getDockerError(e));}}if(count){refresh();toast.success(count+' file(s) uploaded');}if(errors.length)toast.error(errors.join(' · '));});
  }
  const rename=(entry:FileEntry)=>setMutation({action:'rename',entries:[entry],name:entry.name});
  const remove=(items:FileEntry[])=>setMutation({action:'delete',entries:items,name:''});
  const copyPath=(entry:FileEntry)=>{void navigator.clipboard.writeText(entry.path).then(()=>toast.success('Path copied')).catch(()=>toast.error('Clipboard unavailable'));};
  const context=(entry:FileEntry,children:ReactNode)=><ContextMenu><ContextMenuTrigger asChild>{children}</ContextMenuTrigger><ContextMenuContent className="min-w-48">
    <ContextMenuItem disabled={disabled||!['FILE','DIRECTORY'].includes(entry.type)} onSelect={()=>open(entry)}><FolderOpen className="mr-2 size-4"/>Open</ContextMenuItem>
    <ContextMenuItem disabled={disabled||entry.type!=='FILE'} onSelect={()=>download([entry])}><Download className="mr-2 size-4"/>Download</ContextMenuItem>
    <ContextMenuItem disabled={disabled} onSelect={()=>rename(entry)}><Pencil className="mr-2 size-4"/>Rename</ContextMenuItem>
    <ContextMenuItem onSelect={()=>copyPath(entry)}><Copy className="mr-2 size-4"/>Copy path</ContextMenuItem>
    <ContextMenuItem onSelect={()=>setProperties(entry)}><Info className="mr-2 size-4"/>Properties</ContextMenuItem>
    <ContextMenuSeparator/><ContextMenuItem disabled={disabled} className="text-destructive" onSelect={()=>remove([entry])}><Trash2 className="mr-2 size-4"/>Delete</ContextMenuItem>
  </ContextMenuContent></ContextMenu>;
  if(edit)return <DockerFileEditor key={edit} target={target} path={edit} onClose={()=>setEdit(null)} onDirtyChange={reportDirty} onSaved={refresh} fullscreen={fullscreen} onToggleFullscreen={onToggleFullscreen??(()=>{})}/>;
  const viewProps={entries:visible,selectedPaths:selected,isCut:()=>false,onSelect:select,onToggle:toggle,onOpen:open,renderContextMenu:context};
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-1 overflow-hidden">
    <FileManagerBreadcrumb currentPath={path} breadcrumbs={getBreadcrumbs(path)} canGoBack={history.index>0&&!busy} canGoForward={history.index<history.paths.length-1&&!busy} canGoUp={path!=='/'&&!busy} refreshing={loading||busy} search={search} onSearchChange={v=>{setSearch(v);setSelected(new Set());}} onNavigate={navigate} onBack={()=>move(-1)} onForward={()=>move(1)} onUp={()=>navigate(parent(path))} onHome={()=>navigate('/')} onRefresh={()=>{if(!busy)refresh();}}/>
    <div className="flex shrink-0 flex-wrap items-center gap-1 rounded-md border px-1 py-0.5">
      <FileManagerButton icon={FilePlus} label="New file" disabled={disabled} onClick={()=>setMutation({action:'newfile',entries:[],name:''})}/>
      <FileManagerButton icon={FolderPlus} label="New folder" disabled={disabled} onClick={()=>setMutation({action:'mkdir',entries:[],name:''})}/>
      <input type="file" multiple hidden ref={input} onChange={e=>upload(e.target.files)}/>
      <FileManagerButton icon={Upload} label="Upload" disabled={disabled} onClick={()=>input.current?.click()}/>
      <label className="flex items-center gap-1 px-1 text-xs"><input type="checkbox" checked={overwrite} disabled={busy} onChange={e=>setOverwrite(e.target.checked)}/>Overwrite</label>
      <div className="mx-1 h-5 border-l"/>
      <FileManagerButton icon={FolderOpen} label="Open" iconOnly disabled={disabled||chosen.length!==1||!['FILE','DIRECTORY'].includes(chosen[0]?.type)} onClick={()=>open(chosen[0])}/>
      <FileManagerButton icon={Download} label="Download" iconOnly disabled={disabled||!chosen.length||chosen.some(e=>e.type!=='FILE')} onClick={()=>download(chosen)}/>
      <FileManagerButton icon={Pencil} label="Rename" iconOnly disabled={disabled||chosen.length!==1} onClick={()=>rename(chosen[0])}/>
      <FileManagerButton icon={Trash2} label="Delete" destructive iconOnly disabled={disabled||!chosen.length} onClick={()=>remove(chosen)}/>
      <FileManagerButton icon={Info} label="Properties" iconOnly disabled={chosen.length!==1} onClick={()=>setProperties(chosen[0])}/>
      <div className="ml-auto flex gap-1"><FileManagerButton icon={List} label="List view" iconOnly active={!grid} onClick={()=>setGrid(false)}/><FileManagerButton icon={Grid2X2} label="Grid view" iconOnly active={grid} onClick={()=>setGrid(true)}/></div>
    </div>
    {error&&<p role="alert" className="shrink-0 rounded border border-destructive/30 px-2 py-1 text-xs text-destructive">{error}</p>}
    {mutation&&<form className="flex shrink-0 flex-wrap items-center gap-2 rounded border bg-muted/30 p-1.5" onSubmit={e=>{e.preventDefault();submitOperation();}}>
      <span className="text-xs font-medium">{mutation.action==='delete'?'Delete '+mutation.entries.length+' selected item(s)? Only empty folders can be removed.':mutation.action==='mkdir'?'New folder name':mutation.action==='newfile'?'New file name':'Rename '+mutation.entries[0]?.name}</span>
      {mutation.action!=='delete'&&<Input className="h-7 min-w-32 flex-1 text-xs" value={mutation.name} onChange={e=>setMutation({...mutation,name:e.target.value})} autoFocus/>}
      <Button size="sm" className="h-7" type="submit" variant={mutation.action==='delete'?'destructive':'default'} disabled={disabled}>Confirm</Button><Button type="button" size="sm" className="h-7" variant="ghost" disabled={busy} onClick={()=>setMutation(null)}>Cancel</Button>
    </form>}
    {properties&&<div className="flex shrink-0 flex-wrap items-center gap-3 rounded border px-2 py-1 text-xs"><span className="min-w-0 break-all font-mono">{properties.path}</span><span>{properties.type}</span><span>{formatFileSize(properties.size)}</span><span>{formatFileDate(properties.modifiedAt)}</span><span>{properties.permissions}</span><Button size="sm" variant="ghost" className="ml-auto h-7" onClick={()=>setProperties(null)}>Close</Button></div>}
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-md border">
      {loading?<p className="p-4 text-center text-xs text-muted-foreground">Loading folder…</p>:!visible.length?<p className="p-4 text-center text-xs text-muted-foreground">{error?'Directory unavailable.':search?'No matching files.':'Empty folder.'}</p>:grid?<FileGridView {...viewProps}/>:<FileListView {...viewProps} allSelected={allSelected} partiallySelected={chosen.length>0&&!allSelected} sortField={sortField} sortDirection={sortDirection} onToggleAll={()=>{if(!disabled)setSelected(allSelected?new Set():new Set(visible.map(e=>e.path)));}} onSort={field=>{setSortDirection(field===sortField&&sortDirection==='asc'?'desc':'asc');setSortField(field);}} onProperties={setProperties}/>}
    </div>
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground"><span>{visible.length} / {entries.length} entries · {chosen.length} selected {listing?.truncated?'· Listing limited':''}</span><span>{busy?'Working…':kind==='volumes'?'Local volume':'Container user permissions'} · 8 MiB transfer · 256 KiB editor</span></div>
  </section>;
}
