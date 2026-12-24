import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, ChevronRight, ClipboardPaste, Copy, Download, File as FileIcon, FilePlus, Folder, FolderPlus, Home, Info, LayoutGrid, List, Loader2, MoreHorizontal, Pencil, RefreshCw, Scissors, Search, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAvailablePanelHeight } from '../../shared/useAvailablePanelHeight';
import { downloadFile, fileOperation, joinKey, listFiles, parentKey, uploadFile, validKey, type FileTarget } from '../../shared/fileWorkspaceApi';
import type { HuggingFaceBucketFile, HuggingFaceBucketIdentifier } from '../types/bucket.types';
import { formatBytes, formatDate, getFileName, isDirectory } from '../utils/bucket.utils';
import { S3CredentialsButton } from '../../shared/S3CredentialsPanel';
import BucketWorkspaceEditor from './BucketWorkspaceEditor';

interface Props { identifier:HuggingFaceBucketIdentifier; bucketUri:string; target?:FileTarget; onLockedChange?:(locked:boolean)=>void }
type DialogAction='create'|'mkdir'|'rename'|'delete'|'upload'|'properties';
type ActionDialog={action:DialogAction; entries:HuggingFaceBucketFile[]};
const id=(f:HuggingFaceBucketFile)=>f.path+(isDirectory(f.type)?'/':'');
const clean=(f:HuggingFaceBucketFile)=>isDirectory(f.type)?f.path.replace(/\/+$/,''):f.path;
const LIMIT=64*1024*1024;
const errorText=(err:unknown)=>err instanceof Error?err.message:'Operation failed';
export default function BucketFileExplorer({identifier,bucketUri,target:provided,onLockedChange}:Props){
  const fallback=useMemo<FileTarget>(()=>({scope:'bucket',accountId:identifier.accountId,owner:identifier.owner,name:identifier.bucketName}),[identifier.accountId,identifier.owner,identifier.bucketName]);
  const target=provided??fallback;
  const readOnly=!!target.mount?.readOnly;
  const {ref,height}=useAvailablePanelHeight(300);
  const [prefix,setPrefix]=useState('');
  const [pathDraft,setPathDraft]=useState('/');
  const [entries,setEntries]=useState<HuggingFaceBucketFile[]>([]);
  const [loadedPrefix,setLoadedPrefix]=useState<string|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [revision,setRevision]=useState(0);
  const [search,setSearch]=useState('');
  const [grid,setGrid]=useState(false);
  const [sort,setSort]=useState<'name'|'size'|'date'>('name');
  const [descending,setDescending]=useState(false);
  const [selected,setSelected]=useState<Set<string>>(new Set());
  const [clipboard,setClipboard]=useState<{move:boolean;entries:HuggingFaceBucketFile[]}|null>(null);
  const [dialog,setDialog]=useState<ActionDialog|null>(null);
  const [dialogError,setDialogError]=useState('');
  const [input,setInput]=useState('');
  const [files,setFiles]=useState<File[]>([]);
  const [replace,setReplace]=useState(false);
  const [busy,setBusy]=useState(false);
  const [progress,setProgress]=useState('');
  const active=useRef(true);
  const running=useRef(false);
  const [openPath,setOpenPath]=useState<string|null>(null);
  const [dirty,setDirty]=useState(false);
  const [editorBusy,setEditorBusy]=useState(false);
  const scroll=useRef<HTMLDivElement>(null);
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  useEffect(()=>{onLockedChange?.(busy||editorBusy||!!openPath);return()=>onLockedChange?.(false);},[busy,editorBusy,openPath,onLockedChange]);
  useEffect(()=>{
    if(!dirty&&!busy&&!editorBusy)return;
    const handler=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};
    window.addEventListener('beforeunload',handler);return()=>window.removeEventListener('beforeunload',handler);
  },[dirty,busy,editorBusy]);
  const refresh=useCallback(()=>setRevision(v=>v+1),[]);
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setError('');
    listFiles(target,prefix,controller.signal).then(value=>{
      if(controller.signal.aborted)return;
      setEntries(value);setLoadedPrefix(prefix);
      setSelected(old=>new Set([...old].filter(k=>value.some(f=>id(f)===k))));
    }).catch(err=>{if(!controller.signal.aborted)setError(errorText(err));})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[target,prefix,revision]);
  const current=useMemo(()=>loadedPrefix===prefix?entries:[],[loadedPrefix,prefix,entries]);
  const visible=useMemo(()=>current.filter(f=>getFileName(f.path).toLowerCase().includes(search.toLowerCase())).sort((a,b)=>{
    const dir=Number(isDirectory(b.type))-Number(isDirectory(a.type));if(dir)return dir;
    const cmp=sort==='size'?(a.size??0)-(b.size??0):sort==='date'?(a.mtime??a.uploadedAt??'').localeCompare(b.mtime??b.uploadedAt??''):getFileName(a.path).localeCompare(getFileName(b.path),undefined,{numeric:true});
    return (descending?-1:1)*cmp;
  }),[current,search,sort,descending]);
  const selectedEntries=current.filter(f=>selected.has(id(f)));
  const navigate=(key:string)=>{
    if(running.current||editorBusy||openPath)return;
    const next=key.replace(/\/+$/,'');
    if(next&&!validKey(next)){toast.error('Invalid object path');return;}
    setPrefix(next);setPathDraft('/'+next);setSearch('');setSelected(new Set());
    if(scroll.current)scroll.current.scrollTop=0;
  };
  const open=(f:HuggingFaceBucketFile)=>{if(!busy){if(isDirectory(f.type))navigate(clean(f));else setOpenPath(f.path);}};
  const copyPath=(f:HuggingFaceBucketFile)=>void navigator.clipboard.writeText(bucketUri.replace(/\/$/,'')+'/'+clean(f)).then(()=>toast.success('Path copied'),()=>toast.error('Unable to copy path'));
  const toggle=(f:HuggingFaceBucketFile)=>setSelected(old=>{const next=new Set(old);if(next.has(id(f)))next.delete(id(f));else next.add(id(f));return next;});
  const show=(action:DialogAction,items:HuggingFaceBucketFile[]=[])=>{
    setDialogError('');setInput(action==='rename'&&items[0]?getFileName(items[0].path):'');setFiles([]);setReplace(false);setDialog({action,entries:items});
  };
  const perform=async(tasks:(()=>Promise<unknown>)[],label:string)=>{
    if(running.current||readOnly)return 0;
    if(tasks.length>100){toast.error('Select at most 100 entries at a time');return 0;}
    running.current=true;setBusy(true);setDialogError('');let done=0;
    try{
      for(const task of tasks){setProgress((done+1)+'/'+tasks.length);await task();done++;}
      if(active.current){toast.success(label);setDialog(null);setSelected(new Set());}
    }catch(err){if(active.current){
      const message=(done?done+' completed. ':'')+errorText(err);
      toast.error(message);
      // Keep creation input available on failure, but don't automatically retry.
      if(!done&&(dialog?.action==='mkdir'||dialog?.action==='create'))setDialogError(message);
      else setDialog(null);
    }}
    finally{running.current=false;if(active.current){setBusy(false);setProgress('');refresh();}}
    return done;
  };
  const submit=()=>{
    if(!dialog||busy||readOnly)return;
    const {action,entries:items}=dialog;
    if(action==='create'||action==='mkdir'){
      const path=joinKey(prefix,input);
      if(!validKey(path)){toast.error('Enter a valid relative path');return;}
      void perform([()=>fileOperation(target,{op:action,path})],action==='mkdir'?'Folder created':'File created');
    }else if(action==='rename'){
      if(!items[0]||!input||input.includes('/')||!validKey(input)){toast.error('Enter a valid name');return;}
      const f=items[0];const destination=joinKey(parentKey(clean(f)),input);
      void perform([()=>fileOperation(target,{op:'move',path:clean(f),destination,directory:isDirectory(f.type)})],'Renamed');
    }else if(action==='delete'&&input==='DELETE'){
      void perform(items.map(f=>()=>fileOperation(target,{op:'delete',path:clean(f),directory:isDirectory(f.type)})),'Deleted');
    }else if(action==='upload'&&files.length){
      if(files.some(f=>f.size>LIMIT||!validKey(joinKey(prefix,f.name)))){toast.error('Invalid filename or file exceeds 64 MiB');return;}
      void perform(files.map(f=>()=>uploadFile(target,joinKey(prefix,f.name),f,replace)),'Upload complete');
    }
  };
  const stage=(move:boolean,items:HuggingFaceBucketFile[])=>{if(!readOnly&&items.length){setClipboard({move,entries:items});toast.success((move?'Cut ':'Copied ')+items.length+' item(s). Navigate then paste.');}};
  const paste=()=>{
    if(!clipboard||readOnly||busy)return;
    const clip=clipboard;const tasks=clip.entries.map(f=>()=>fileOperation(target,{op:clip.move?'move':'copy',path:clean(f),destination:joinKey(prefix,getFileName(f.path)),directory:isDirectory(f.type)}));
    if(clip.move&&!window.confirm('Move '+clip.entries.length+' item(s) here? Source files will be removed after copy verification.'))return;
    void perform(tasks,clip.move?'Move complete':'Copy complete').then(done=>{
      if(clip.move&&done>0&&active.current)setClipboard(old=>old===clip?(done===clip.entries.length?null:{...clip,entries:clip.entries.slice(done)}):old);
    });
  };
  const download=(f:HuggingFaceBucketFile)=>void downloadFile(target,f.path).catch(err=>toast.error(errorText(err)));
  const actions=(f:HuggingFaceBucketFile)=><DropdownMenu>
    <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="size-7" aria-label={'Actions for '+getFileName(f.path)}><MoreHorizontal className="size-4"/></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="min-w-44">
      <DropdownMenuItem onClick={()=>open(f)} disabled={busy}>{isDirectory(f.type)?<Folder className="size-4"/>:<FileIcon className="size-4"/>}Open</DropdownMenuItem>
      {!isDirectory(f.type)&&<DropdownMenuItem onClick={()=>download(f)}><Download className="size-4"/> Download</DropdownMenuItem>}
      <DropdownMenuItem onClick={()=>copyPath(f)}><Copy className="size-4"/>Copy path</DropdownMenuItem>
      {!readOnly&&<>
      <DropdownMenuItem disabled={busy} onClick={()=>stage(false,[f])}><Copy className="size-4"/>Copy</DropdownMenuItem>
      <DropdownMenuItem disabled={busy} onClick={()=>stage(true,[f])}><Scissors className="size-4"/>Cut</DropdownMenuItem>
      <DropdownMenuItem disabled={busy} onClick={()=>show('rename',[f])}><Pencil className="size-4"/>Rename</DropdownMenuItem>
      <DropdownMenuItem disabled={busy} className="text-destructive" onClick={()=>show('delete',[f])}><Trash2 className="size-4"/>Delete</DropdownMenuItem></>}
      <DropdownMenuItem onClick={()=>show('properties',[f])}><Info className="size-4"/>Properties</DropdownMenuItem>
    </DropdownMenuContent></DropdownMenu>;
  const sortBy=(key:'name'|'size'|'date')=>{if(sort===key)setDescending(!descending);else{setSort(key);setDescending(false);}};
  const fileIcon=(f:HuggingFaceBucketFile)=>isDirectory(f.type)?<Folder className="size-4 shrink-0 fill-amber-500/20 text-amber-500"/>:<FileIcon className="size-4 shrink-0 text-sky-500"/>;
  return <div ref={ref} className="flex min-h-0 min-w-0 flex-col gap-2 overflow-hidden" style={{height:height??'min(68dvh, 680px)',overflowAnchor:'none'}}>
    {openPath?<BucketWorkspaceEditor target={target} path={openPath} readOnly={readOnly} onClose={()=>setOpenPath(null)} onSaved={refresh} onBusyChange={setEditorBusy} onDirtyChange={setDirty}/>:<>
      <div className="shrink-0 overflow-hidden rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-1.5 border-b px-2 py-1.5">
          <Button size="icon" variant="ghost" className="size-8" disabled={busy||!prefix} onClick={()=>navigate(parentKey(prefix))} title="Parent folder" aria-label="Parent folder"><ArrowUp className="size-4"/></Button>
          <Button size="icon" variant="ghost" className="size-8" disabled={busy||!prefix} onClick={()=>navigate('')} title="Root" aria-label="Root"><Home className="size-4"/></Button>
          <nav aria-label="Folder path" className="flex min-w-32 flex-1 items-center gap-0.5 overflow-x-auto whitespace-nowrap text-xs">
            <button disabled={busy} onClick={()=>navigate('')} className="font-medium hover:underline">Root</button>{prefix.split('/').filter(Boolean).map((part,i,all)=><span className="flex shrink-0 items-center" key={i}><ChevronRight className="size-3 text-muted-foreground"/><button disabled={busy} onClick={()=>navigate(all.slice(0,i+1).join('/'))} className="hover:underline">{part}</button></span>)}
          </nav>
          {readOnly?<Badge variant="outline">Read only</Badge>:<>
            <Button size="sm" variant="outline" disabled={busy} onClick={()=>show('create')}><FilePlus className="size-4"/>File</Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={()=>show('mkdir')}><FolderPlus className="size-4"/>Folder</Button>
            <S3CredentialsButton accountId={target.accountId} disabled={busy}/><Button size="sm" disabled={busy} onClick={()=>show('upload')}><Upload className="size-4"/>Upload</Button>
          </>}
          <Button size="icon" variant="ghost" className="size-8" title="Refresh" aria-label="Refresh" disabled={loading||busy} onClick={refresh}><RefreshCw className={'size-4 '+(loading?'animate-spin':'')}/></Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 px-2 py-1.5">
          <form className="flex min-w-32 flex-1 items-center gap-1" onSubmit={e=>{e.preventDefault();if(!pathDraft.startsWith('/')){toast.error('Use an absolute display path starting with /');return;}navigate(pathDraft.slice(1));}}><Input aria-label="Folder path" className="h-8 font-mono text-xs" value={pathDraft} onChange={e=>setPathDraft(e.target.value)} disabled={busy}/><Button size="sm" variant="outline" disabled={busy}>Go</Button></form>
          <div className="relative w-40 max-w-full"><Search className="absolute left-2 top-2 size-4 text-muted-foreground"/><Input className="h-8 pl-7 text-xs" placeholder="Filter files" value={search} onChange={e=>setSearch(e.target.value)}/></div>
          {!readOnly&&<><Button size="icon" variant="ghost" className="size-8" title="Copy selected" aria-label="Copy selected" disabled={busy||!selectedEntries.length} onClick={()=>stage(false,selectedEntries)}><Copy className="size-4"/></Button>
          <Button size="icon" variant="ghost" className="size-8" title="Cut selected" aria-label="Cut selected" disabled={busy||!selectedEntries.length} onClick={()=>stage(true,selectedEntries)}><Scissors className="size-4"/></Button>
          <Button size="icon" variant="ghost" className="size-8" title="Paste" aria-label="Paste" disabled={busy||!clipboard} onClick={paste}><ClipboardPaste className="size-4"/></Button>
          <Button size="icon" variant="ghost" className="size-8 text-destructive" title="Delete selected" aria-label="Delete selected" disabled={busy||!selectedEntries.length} onClick={()=>show('delete',selectedEntries)}><Trash2 className="size-4"/></Button></>}
          <Button size="icon" variant="ghost" className="size-8" aria-label="Toggle list or grid" title="Toggle list or grid" onClick={()=>setGrid(v=>!v)}>{grid?<List className="size-4"/>:<LayoutGrid className="size-4"/>}</Button>
        </div>
      </div>
      {error&&<div role="alert" className="shrink-0 rounded-md border border-destructive/40 px-3 py-2 text-xs text-destructive">{error} <button onClick={refresh} className="underline">Retry</button></div>}
      <div ref={scroll} className="min-h-0 flex-1 overflow-auto overscroll-contain rounded-lg border bg-card" style={{overflowAnchor:'none'}}>
        {loading&&loadedPrefix!==prefix?<div className="grid h-full place-items-center"><Loader2 className="size-5 animate-spin text-muted-foreground"/></div>:
          !visible.length?<div className="grid h-full place-items-center text-sm text-muted-foreground">{error?'Folder unavailable':search?'No matching files':'Empty folder'}</div>:
          grid?<div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">{visible.map(f=><div key={id(f)} className={'min-w-0 rounded border p-2 '+(selected.has(id(f))?'bg-primary/10':'hover:bg-muted/30')}><div className="flex items-center justify-between"><input type="checkbox" aria-label={'Select '+f.path} checked={selected.has(id(f))} onChange={()=>toggle(f)}/>{actions(f)}</div><button onClick={()=>open(f)} className="flex w-full flex-col items-center gap-2 py-2" title={f.path}>{fileIcon(f)}<span className="max-w-full truncate text-xs">{getFileName(f.path)}</span><span className="text-xs text-muted-foreground">{isDirectory(f.type)?'Folder':formatBytes(f.size)}</span></button></div>)}</div>:
          <table className="w-full text-sm"><thead className="sticky top-0 z-10 bg-card text-xs text-muted-foreground"><tr className="border-b"><th className="w-9 p-2"><input type="checkbox" aria-label="Select all visible" checked={visible.length>0&&visible.every(f=>selected.has(id(f)))} onChange={()=>setSelected(visible.every(f=>selected.has(id(f)))?new Set():new Set(visible.map(id)))}/></th><th className="p-2 text-left"><button onClick={()=>sortBy('name')}>Name {sort==='name'?(descending?'↓':'↑'):''}</button></th><th className="p-2 text-left">Type</th><th className="p-2 text-right"><button onClick={()=>sortBy('size')}>Size {sort==='size'?(descending?'↓':'↑'):''}</button></th><th className="p-2 text-left"><button onClick={()=>sortBy('date')}>Modified {sort==='date'?(descending?'↓':'↑'):''}</button></th><th className="w-12 p-2 text-right">Actions</th></tr></thead><tbody>{visible.map(f=><tr key={id(f)} className={'border-b last:border-none '+(selected.has(id(f))?'bg-primary/10':'hover:bg-muted/30')}><td className="p-2"><input type="checkbox" aria-label={'Select '+f.path} checked={selected.has(id(f))} onChange={()=>toggle(f)}/></td><td className="max-w-[28rem] p-2"><button disabled={busy} onClick={()=>open(f)} title={f.path} className="flex max-w-full items-center gap-2 text-left hover:text-primary">{fileIcon(f)}<span className="truncate">{getFileName(f.path)}</span></button></td><td className="p-2 text-xs text-muted-foreground">{isDirectory(f.type)?'Folder':f.contentType||'File'}</td><td className="whitespace-nowrap p-2 text-right text-xs">{isDirectory(f.type)?'—':formatBytes(f.size)}</td><td className="whitespace-nowrap p-2 text-xs text-muted-foreground">{formatDate(f.mtime||f.uploadedAt)}</td><td className="p-1 text-right">{actions(f)}</td></tr>)}</tbody></table>}
      </div>
      <div className="flex shrink-0 items-center gap-3 px-1 text-xs text-muted-foreground"><span>{visible.length} items · {selected.size} selected</span>{clipboard&&<span>{clipboard.entries.length} {clipboard.move?'cut':'copied'}</span>}{busy&&<span className="ml-auto flex items-center gap-1"><Loader2 className="size-3 animate-spin"/>{progress}</span>}<span className="ml-auto truncate" title={bucketUri}>{bucketUri}</span></div>
    </>}
    <Dialog open={!!dialog} onOpenChange={v=>{if(!v&&!busy)setDialog(null);}}><DialogContent>
      <DialogHeader><DialogTitle>{dialog?.action==='properties'?'Properties':dialog?.action==='mkdir'?'New folder':dialog?.action==='create'?'New file':dialog?.action==='rename'?'Rename':dialog?.action==='delete'?'Delete items':'Upload files'}</DialogTitle><DialogDescription>{dialog?.action==='delete'?'Deletion is permanent, including all objects under selected folders. Type DELETE to confirm.':dialog?.action==='mkdir'?'Folders use object prefixes; an empty folder is represented by a .keep marker.':dialog?.action==='upload'?'Maximum 64 MiB per file. Existing files are protected unless replacement is selected.':dialog?.action==='rename'?'Renames copy objects then remove verified originals. This operation is not atomic.':'Current folder: /'+prefix}</DialogDescription></DialogHeader>
      {dialog?.action==='properties'?<div className="space-y-2 text-sm break-all">{dialog.entries.map(f=><div key={id(f)}><p className="font-medium">{f.path}</p><p>Type: {f.type}</p><p>Size: {formatBytes(f.size)}</p><p>Modified: {formatDate(f.mtime||f.uploadedAt)}</p><p>Hash: {f.xetHash||'Not available'}</p><p>Mode: {f.mode==null?'Not available':(f.mode&0o777).toString(8)}</p></div>)}</div>:
      dialog?.action==='upload'?<div className="space-y-3"><Input type="file" multiple disabled={busy} onChange={e=>setFiles(Array.from(e.target.files??[]))}/><div className="max-h-36 overflow-auto text-xs text-muted-foreground">{files.map((f,i)=><p key={i}>{f.name} · {formatBytes(f.size)}</p>)}</div><label className="flex gap-2 text-sm"><input type="checkbox" checked={replace} disabled={busy} onChange={e=>setReplace(e.target.checked)}/>Replace existing files</label></div>:
      <Input autoFocus disabled={busy} value={input} onChange={e=>setInput(e.target.value)} placeholder={dialog?.action==='delete'?'DELETE':'Name or relative path'} onKeyDown={e=>{if(e.key==='Enter')submit();}}/>}
      {dialogError&&<div role="alert" className="max-h-36 overflow-auto rounded-md border border-destructive/30 bg-destructive/5 p-2 text-xs text-destructive">{dialogError}</div>}
      <DialogFooter><Button variant="outline" disabled={busy} onClick={()=>setDialog(null)}>{dialog?.action==='properties'?'Close':'Cancel'}</Button>{dialog?.action!=='properties'&&<Button variant={dialog?.action==='delete'?'destructive':'default'} disabled={busy||readOnly||(dialog?.action==='upload'?!files.length:dialog?.action==='delete'?input!=='DELETE':!input)} onClick={submit}>{busy?<><Loader2 className="size-4 animate-spin"/>{progress}</>:dialog?.action==='delete'?'Delete':dialog?.action==='upload'?'Upload':'Confirm'}</Button>}</DialogFooter>
    </DialogContent></Dialog>
  </div>;
}
