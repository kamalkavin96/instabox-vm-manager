import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { Archive, ArrowRightLeft, Copy, Download, FilePlus, FolderOpen, FolderPlus, Grid2X2, Info, List, Maximize2, Minimize2, Pencil, RefreshCw, Shield, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu';
import { toast } from 'sonner';
import FileManagerBreadcrumb from '@/features/instabox/filemanager/components/FileManagerBreadcrumb';
import FileManagerButton from '@/features/instabox/filemanager/components/FileManagerButton';
import FileListView from '@/features/instabox/filemanager/components/views/FileListView';
import FileGridView from '@/features/instabox/filemanager/components/views/FileGridView';
import type { FileEntry, FileSortField, FileSortDirection } from '@/features/instabox/filemanager/types/fileManager.types';
import { formatFileDate, formatFileSize, getBreadcrumbs, getExtension, sortFiles } from '@/features/instabox/filemanager/utils/fileManager.utils';
import { request, url, withQuery, errorText, vmPath } from './api';
import OracleFileEditor from './OracleFileEditor';
import SshAccess from './SshAccess';

type RemoteEntry={name:string;path:string;directory:boolean;symbolicLink:boolean;size:number;modified:number;type?:string;permission?:string;uid?:number;gid?:number};
type Listing={path:string;entries:RemoteEntry[]};
type ItemResult={path:string;success:boolean;message:string};
type Action='mkdir'|'touch'|'rename'|'delete'|'copy'|'move'|'chmod';
type Operation={action:Action;entries:FileEntry[];name:string};
const join=(p:string,n:string)=>(p==='/'?'':p)+'/'+n;
const parent=(p:string)=>p.slice(0,p.lastIndexOf('/'))||'/';
function adapt(e:RemoteEntry):FileEntry{
  const date=new Date(e.modified*1000);
  return {name:e.name,path:e.path,type:e.symbolicLink?'SYMBOLIC_LINK':e.directory?'DIRECTORY':e.type&&e.type!=='REGULAR'?'OTHER':'FILE',size:e.size,extension:getExtension(e.name),modifiedAt:Number.isNaN(date.getTime())?null:date.toISOString(),accessedAt:null,permissions:e.permission||'—',permissionText:e.permission||'—',uid:e.uid??-1,gid:e.gid??-1,hidden:e.name.startsWith('.'),symbolicLink:e.symbolicLink};
}
const validName=(n:string)=>Boolean(n.trim())&&!n.includes('/')&&!n.includes('\\')&&!n.includes('\0')&&!['.','..'].includes(n);
const absolute=(p:unknown):p is string=>typeof p==='string'&&p.startsWith('/')&&!p.includes('\0')&&!p.split('/').some(x=>x==='..'||x==='.');
function Explorer({base,onDirtyChange,onBusyChange}:{base:string;onDirtyChange:(dirty:boolean)=>void;onBusyChange:(busy:boolean)=>void}){
  const root=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),flight=useRef(false),anchor=useRef<string|null>(null);
  const [history,setHistory]=useState({paths:['.'],index:0}),[home,setHome]=useState<string|null>(null);
  const path=history.paths[history.index];
  const [listing,setListing]=useState<{requested:string;value:Listing}|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[version,setVersion]=useState(0);
  const [busy,setBusy]=useState(''),[failed,setFailed]=useState<ItemResult[]>([]),[progress,setProgress]=useState<number|null>(null);
  const [search,setSearch]=useState(''),[hidden,setHidden]=useState(false),[filter,setFilter]=useState('all'),[grid,setGrid]=useState(false),[sort,setSort]=useState<FileSortField>('name'),[direction,setDirection]=useState<FileSortDirection>('asc');
  const [chosen,setChosen]=useState<Set<string>>(new Set()),[operation,setOperation]=useState<Operation|null>(null),[properties,setProperties]=useState<FileEntry|null>(null),[edit,setEdit]=useState<string|null>(null);
  const [fullscreen,setFullscreen]=useState(false),[drag,setDrag]=useState(false);
  const refresh=useCallback(()=>setVersion(v=>v+1),[]);
  useEffect(()=>{const c=new AbortController();setLoading(true);setError('');
    request<Listing>(withQuery(base,{path}),{signal:c.signal}).then(value=>{if(!c.signal.aborted){if(!value||!Array.isArray(value.entries)||!absolute(value.path)||value.entries.some(e=>!e||typeof e.name!=='string'||!absolute(e.path)||typeof e.size!=='number'||typeof e.modified!=='number'))throw new Error('Invalid directory response');setListing({requested:path,value});if(path==='.')setHome(value.path);}}).catch(e=>{if(!c.signal.aborted)setError(errorText(e));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});
    return()=>c.abort();},[base,path,version]);
  useEffect(()=>{const change=()=>setFullscreen(document.fullscreenElement===root.current);document.addEventListener('fullscreenchange',change);return()=>document.removeEventListener('fullscreenchange',change);},[]);
  useEffect(()=>()=>onBusyChange(false),[onBusyChange]);
  const toggleFullscreen=()=>{const op=document.fullscreenElement===root.current?document.exitFullscreen():root.current?.requestFullscreen();if(op)void op.catch(()=>toast.error('Fullscreen unavailable'));};
  const data=listing?.requested===path?listing.value:null;
  // '.' is an SFTP home-directory request, never a UI breadcrumb path.
  const actual=data?.path??(path==='.'?(home??''):path);
  const resolved=absolute(actual);
  const valid=Boolean(data)&&resolved&&!loading&&!error&&!busy;
  const entries=useMemo(()=>data?.entries.map(adapt)??[],[data]);
  const visible=useMemo(()=>sortFiles(entries.filter(e=>(hidden||!e.hidden)&&(filter==='all'||(filter==='folders'?e.type==='DIRECTORY':e.type!=='DIRECTORY'))&&e.name.toLowerCase().includes(search.toLowerCase())),sort,direction),[entries,hidden,filter,search,sort,direction]);
  const selected=visible.filter(e=>chosen.has(e.path)),all=visible.length>0&&selected.length===visible.length;
  const reset=()=>{setChosen(new Set());anchor.current=null;setSearch('');setOperation(null);setProperties(null);setFailed([]);};
  function navigate(next:string){if(flight.current||edit)return;if(next!=='.'&&!absolute(next)){toast.error('Enter an absolute path without dot traversal.');return;}if(next===actual||next===path){if(error)refresh();return;}reset();setHistory(h=>({paths:[...h.paths.slice(0,h.index+1),next],index:h.index+1}));}
  function move(delta:number){if(flight.current||edit)return;reset();setHistory(h=>({...h,index:Math.min(h.paths.length-1,Math.max(0,h.index+delta))}));}
  const toggle=(p:string)=>{if(!valid)return;setChosen(old=>{const n=new Set(old);if(n.has(p))n.delete(p);else n.add(p);return n;});anchor.current=p;};
  function select(e:FileEntry,event:MouseEvent){
    if(!valid)return;if(event.shiftKey&&anchor.current){const a=visible.findIndex(x=>x.path===anchor.current),b=visible.findIndex(x=>x.path===e.path);if(a>=0&&b>=0){setChosen(new Set(visible.slice(Math.min(a,b),Math.max(a,b)+1).map(x=>x.path)));return;}}
    if(event.ctrlKey||event.metaKey){toggle(e.path);return;}setChosen(new Set([e.path]));anchor.current=e.path;
  }
  function open(e:FileEntry){if(!valid)return;if(e.type==='DIRECTORY')navigate(e.path);else if(e.type==='FILE')setEdit(e.path);else toast.info('Symbolic links and special files are not opened in the editor. Use an absolute target path.');}
  async function task(label:string,work:()=>Promise<void>,reload=true){
    if(flight.current||!valid)return;flight.current=true;setBusy(label);onBusyChange(true);setFailed([]);setProgress(null);
    try{await work();}catch(e){toast.error(errorText(e));}finally{if(reload){setChosen(new Set());refresh();}flight.current=false;setBusy('');setProgress(null);onBusyChange(false);}
  }
  function form(action:Action,items:FileEntry[]=[]){const e=items[0];setOperation({action,entries:items,name:action==='chmod'?(e?.permissions?.slice(-3).match(/^[0-7]{3}$/)?.[0]??'640'):action==='copy'?join(actual,'copy-'+e?.name):action==='move'?e?.path??'':action==='rename'?e?.name??'':''});}
  function apply(){if(!operation||!valid)return;const op=operation;
    if(['mkdir','touch','rename'].includes(op.action)&&!validName(op.name)){toast.error('Enter a valid name.');return;}
    if(['copy','move'].includes(op.action)&&!absolute(op.name)){toast.error('Enter an absolute destination path.');return;}
    if(op.action==='chmod'&&!/^[0-7]{3}$/.test(op.name)){toast.error('Use a three-digit octal permission.');return;}
    void task('Working…',async()=>{if(op.action==='delete'){
      const results:ItemResult[]=[];for(let i=0;i<op.entries.length;i+=50){const batch=op.entries.slice(i,i+50);try{results.push(...await request<ItemResult[]>(base+'/batch',{method:'POST',body:JSON.stringify(batch.map(x=>({action:'delete',path:x.path})))}));}catch(e){results.push(...batch.map(x=>({path:x.path,success:false,message:errorText(e)})));}}
      setFailed(results.filter(x=>!x.success));toast.success(results.filter(x=>x.success).length+' removed');
    }else{await request(base+'/operation',{method:'POST',body:JSON.stringify({action:op.action,path:op.entries[0]?.path??join(actual,op.name),target:op.action==='rename'?join(actual,op.name):['copy','move','chmod'].includes(op.action)?op.name:undefined})});toast.success('Operation completed');}setOperation(null);});
  }
  function upload(files:FileList|null){const list=Array.from(files??[]);if(input.current)input.current.value='';if(!list.length||!valid)return;
    void task('Uploading…',async()=>{const batches:File[][]=[];let batch:File[]=[],size=0;const results:ItemResult[]=[];for(const file of list){if(file.size>100*1024*1024){results.push({path:file.name,success:false,message:'Exceeds 100 MiB'});continue;}if(batch.length===20||size+file.size>100*1024*1024){batches.push(batch);batch=[];size=0;}batch.push(file);size+=file.size;}if(batch.length)batches.push(batch);
      for(let i=0;i<batches.length;i++){const payload=new FormData();payload.append('directory',actual);batches[i].forEach(f=>payload.append('files',f));try{results.push(...await request<ItemResult[]>(base+'/upload-batch',{method:'POST',body:payload}));}catch(e){results.push(...batches[i].map(f=>({path:f.name,success:false,message:errorText(e)})));}setProgress(Math.round((i+1)*100/batches.length));}
      setFailed(results.filter(r=>!r.success));toast.success(results.filter(r=>r.success).length+' uploaded');});
  }
  function download(entry:FileEntry){const a=document.createElement('a');a.href=url(withQuery(base+'/download',{path:entry.path}));a.download=entry.name;document.body.append(a);a.click();a.remove();}
  const zipParams=new URLSearchParams();selected.forEach(e=>zipParams.append('paths',e.path));
  const zip=url(base+'/download-zip?'+zipParams.toString());
  const canZip=valid&&selected.length>0&&selected.length<=20&&selected.every(e=>e.type==='FILE')&&selected.reduce((n,e)=>n+e.size,0)<=100*1024*1024&&zip.length<6000;
  const copyPath=(e:FileEntry)=>void navigator.clipboard.writeText(e.path).then(()=>toast.success('Path copied')).catch(()=>toast.error('Clipboard unavailable'));
  const context=(e:FileEntry,children:ReactNode)=><ContextMenu><ContextMenuTrigger asChild>{children}</ContextMenuTrigger><ContextMenuContent className="min-w-48">
    <ContextMenuItem disabled={!valid||!['FILE','DIRECTORY'].includes(e.type)} onSelect={()=>open(e)}><FolderOpen className="mr-2 size-4"/>Open</ContextMenuItem>
    <ContextMenuItem disabled={!valid||e.type!=='FILE'} onSelect={()=>download(e)}><Download className="mr-2 size-4"/>Download</ContextMenuItem>
    <ContextMenuItem disabled={!valid} onSelect={()=>form('rename',[e])}><Pencil className="mr-2 size-4"/>Rename</ContextMenuItem>
    <ContextMenuItem disabled={!valid||e.type!=='FILE'} onSelect={()=>form('copy',[e])}><Copy className="mr-2 size-4"/>Duplicate / copy to</ContextMenuItem>
    <ContextMenuItem disabled={!valid} onSelect={()=>form('move',[e])}><ArrowRightLeft className="mr-2 size-4"/>Move to</ContextMenuItem>
    <ContextMenuItem disabled={!valid||e.symbolicLink} onSelect={()=>form('chmod',[e])}><Shield className="mr-2 size-4"/>Permissions</ContextMenuItem>
    <ContextMenuItem onSelect={()=>copyPath(e)}><Copy className="mr-2 size-4"/>Copy path</ContextMenuItem><ContextMenuItem onSelect={()=>setProperties(e)}><Info className="mr-2 size-4"/>Properties</ContextMenuItem>
    <ContextMenuSeparator/><ContextMenuItem disabled={!valid} className="text-destructive" onSelect={()=>form('delete',[e])}><Trash2 className="mr-2 size-4"/>Delete</ContextMenuItem>
  </ContextMenuContent></ContextMenu>;
  const viewProps={entries:visible,selectedPaths:chosen,isCut:()=>false,onSelect:select,onToggle:toggle,onOpen:open,renderContextMenu:context};
  // One persistent flex container; navigation only changes its scrollable list.
  return <div ref={root} className="flex min-h-0 min-w-0 flex-1 flex-col gap-1 overflow-hidden bg-background fullscreen:p-2">
    {edit?<OracleFileEditor key={edit} base={base} path={edit} onClose={()=>setEdit(null)} onSaved={refresh} onDirtyChange={onDirtyChange} onBusyChange={onBusyChange} fullscreen={fullscreen} onToggleFullscreen={toggleFullscreen}/>:<>
      {resolved?<FileManagerBreadcrumb currentPath={actual} breadcrumbs={getBreadcrumbs(actual)} canGoBack={history.index>0&&!busy} canGoForward={history.index<history.paths.length-1&&!busy} canGoUp={actual.startsWith('/')&&actual!=='/'&&!busy} refreshing={loading||!!busy} search={search} onSearchChange={v=>{setSearch(v);setChosen(new Set());}} onNavigate={navigate} onBack={()=>move(-1)} onForward={()=>move(1)} onUp={()=>navigate(parent(actual))} onHome={()=>navigate(home??'.')} onRefresh={()=>{if(!busy)refresh();}}/>:<div className="flex min-h-12 shrink-0 flex-wrap items-center gap-2 border-b px-2 py-1.5 text-xs" role="status">
        <FolderOpen className="size-4 shrink-0 text-amber-500"/>
        <span className="mr-auto text-muted-foreground">{loading?'Resolving SSH home directory…':'SSH home directory unavailable'}</span>
        <Button size="sm" variant="outline" className="h-7" disabled={loading||!!busy} onClick={refresh}><RefreshCw className="size-3.5"/>Retry</Button>
        <Button size="sm" variant="ghost" className="h-7" disabled={!!busy} onClick={()=>navigate('/')}>Open root</Button>
      </div>}
      <div className="flex shrink-0 flex-wrap items-center gap-1 rounded border px-1 py-0.5">
        <FileManagerButton icon={FilePlus} label="New file" disabled={!valid} onClick={()=>form('touch')}/><FileManagerButton icon={FolderPlus} label="New folder" disabled={!valid} onClick={()=>form('mkdir')}/>
        <input type="file" multiple hidden ref={input} onChange={e=>upload(e.target.files)}/><FileManagerButton icon={Upload} label="Upload" disabled={!valid} onClick={()=>input.current?.click()}/>
        <FileManagerButton icon={FolderOpen} label="Open" iconOnly disabled={!valid||selected.length!==1||!['FILE','DIRECTORY'].includes(selected[0]?.type)} onClick={()=>open(selected[0])}/>
        <FileManagerButton icon={Download} label="Download" iconOnly disabled={!valid||selected.length!==1||selected[0]?.type!=='FILE'} onClick={()=>download(selected[0])}/>
        <FileManagerButton icon={Archive} label="Download ZIP" iconOnly disabled={!canZip} onClick={()=>{const a=document.createElement('a');a.href=zip;a.download='oracle-files.zip';document.body.append(a);a.click();a.remove();}}/>
        <FileManagerButton icon={Pencil} label="Rename" iconOnly disabled={!valid||selected.length!==1} onClick={()=>form('rename',selected)}/>
        <FileManagerButton icon={Trash2} label="Delete selected" iconOnly destructive disabled={!valid||!selected.length} onClick={()=>form('delete',selected)}/>
        <FileManagerButton icon={Info} label="Properties" iconOnly disabled={selected.length!==1} onClick={()=>setProperties(selected[0])}/>
        <select aria-label="File type" className="h-7 rounded border bg-background px-1 text-xs" value={filter} onChange={e=>{setFilter(e.target.value);setChosen(new Set());}}><option value="all">All</option><option value="folders">Folders</option><option value="files">Files</option></select>
        <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={hidden} onChange={e=>{setHidden(e.target.checked);setChosen(new Set());}}/>Hidden</label>
        <div className="ml-auto flex gap-0.5"><FileManagerButton icon={List} label="List" iconOnly active={!grid} onClick={()=>setGrid(false)}/><FileManagerButton icon={Grid2X2} label="Grid" iconOnly active={grid} onClick={()=>setGrid(true)}/><FileManagerButton icon={fullscreen?Minimize2:Maximize2} label="Fullscreen" iconOnly onClick={toggleFullscreen}/></div>
      </div>
      {operation&&<form className="flex shrink-0 flex-wrap items-center gap-2 rounded border bg-muted/30 px-2 py-1" onSubmit={e=>{e.preventDefault();apply();}}><span className="text-xs font-medium">{operation.action==='delete'?'Permanently delete '+operation.entries.length+' item(s)? Only empty folders can be deleted.':operation.action==='chmod'?'Octal permission':operation.action==='copy'||operation.action==='move'?'Absolute destination':operation.action==='rename'?'New name':'Name'}</span>{operation.action!=='delete'&&<Input className="h-7 min-w-32 flex-1 text-xs" value={operation.name} onChange={e=>setOperation({...operation,name:e.target.value})} />}<Button type="submit" size="sm" className="h-7" variant={operation.action==='delete'?'destructive':'default'} disabled={!valid}>Confirm</Button><Button type="button" size="sm" className="h-7" variant="ghost" disabled={!!busy} onClick={()=>setOperation(null)}>Cancel</Button></form>}
      {properties&&<div className="flex max-h-24 shrink-0 flex-wrap items-center gap-2 overflow-auto rounded border p-1.5 text-xs"><span className="break-all font-mono">{properties.path}</span><span>{properties.type}</span><span>{formatFileSize(properties.size)}</span><span>{formatFileDate(properties.modifiedAt)}</span><span>{properties.permissions}</span><span>UID {properties.uid} / GID {properties.gid}</span><Button size="sm" className="ml-auto h-7" variant="ghost" onClick={()=>setProperties(null)}>Close</Button></div>}
      {error&&<p className="shrink-0 rounded border border-destructive/30 px-2 py-1 text-xs text-destructive">{error}</p>}
      {!!failed.length&&<div className="max-h-20 shrink-0 overflow-auto rounded border p-1.5 text-xs text-destructive">{failed.map((f,i)=><p key={i}>{f.path}: {f.message}</p>)}</div>}
      <div className={'relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded border '+(drag?'border-primary ring-1 ring-primary':'')} onDragOver={e=>{e.preventDefault();if(valid)setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);upload(e.dataTransfer.files);}}>
        {!data&&loading?<p className="p-3 text-center text-xs text-muted-foreground">Loading directory…</p>:!visible.length?<p className="p-3 text-center text-xs text-muted-foreground">{error?'Directory unavailable.':'No matching files.'}</p>:grid?<FileGridView key={path} {...viewProps}/>:<FileListView key={path} {...viewProps} allSelected={all} partiallySelected={selected.length>0&&!all} sortField={sort} sortDirection={direction} onToggleAll={()=>{if(valid)setChosen(all?new Set():new Set(visible.map(e=>e.path)));}} onSort={field=>{setDirection(field===sort&&direction==='asc'?'desc':'asc');setSort(field);}} onProperties={setProperties}/>}
        {(loading||busy)&&<div className="pointer-events-none absolute top-0 left-0 z-20 h-0.5 w-full bg-primary/10"><div className="h-full animate-pulse bg-primary" style={{width:progress===null?'33%':progress+'%'}}/></div>}
      </div>
      <div className="flex shrink-0 flex-wrap justify-between gap-1 text-[11px] text-muted-foreground"><span>{visible.length}/{entries.length} entries · {selected.length} selected · {formatFileSize(selected.filter(e=>e.type==='FILE').reduce((n,e)=>n+e.size,0))}</span><span>{busy||'SFTP · 100 MiB upload batch · 1 MiB editor'}</span></div>
    </>}
  </div>;
}
export default function OracleVmFiles({tenancyId,instanceId,onDirtyChange,onBusyChange,canChange}:{tenancyId:string;instanceId:string;onDirtyChange:(value:boolean)=>void;onBusyChange:(value:boolean)=>void;canChange?:()=>boolean}){
  return <SshAccess tenancyId={tenancyId} instanceId={instanceId} compact canChange={canChange}><Explorer key={tenancyId+':'+instanceId} base={vmPath(tenancyId,instanceId)+'/files'} onDirtyChange={onDirtyChange} onBusyChange={onBusyChange}/></SshAccess>;
}
