import { useEffect, useRef, useState } from 'react';
import type { editor } from 'monaco-editor';
import { ArrowLeft, Download, FileCode, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import FileEditor from '@/features/instabox/filemanager/components/editor/FileEditor';
import type { FileEditorCursor } from '@/features/instabox/filemanager/components/editor/FileEditor';
import FileEditorToolbar from '@/features/instabox/filemanager/components/editor/FileEditorToolbar';
import FileEditorStatusBar from '@/features/instabox/filemanager/components/editor/FileEditorStatusBar';
import ImagePreview from '@/features/instabox/filemanager/components/preview/ImagePreview';
import { getEditorLanguage, getTextByteSize } from '@/features/instabox/filemanager/utils/fileEditor.utils';
import { request, requestResponse, withQuery, url, errorText, WorkspaceHttpError } from './api';
type Content={path:string;content:string;version:string;size:number;modified:number;permissions:string};
type Props={base:string;path:string;onClose:()=>void;onDirtyChange:(value:boolean)=>void;onBusyChange:(value:boolean)=>void;onSaved:()=>void;fullscreen:boolean;onToggleFullscreen:()=>void};
const LIMIT=1024*1024;
const normalize=(s:string)=>s.replace(/^\uFEFF/,'').replace(/\r\n|\r/g,'\n');
const mimeTypes:Record<string,string>={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',bmp:'image/bmp'};
function imageType(path:string){const ext=path.split('.').pop()?.toLowerCase()??'';return Object.prototype.hasOwnProperty.call(mimeTypes,ext)?mimeTypes[ext]:undefined;}
function matches(bytes:Uint8Array,mime:string){
  return mime==='image/png'?[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n):mime==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:mime==='image/gif'?/^GIF8[79]a$/.test(String.fromCharCode(...bytes.slice(0,6))):mime==='image/webp'?String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP':mime==='image/bmp'&&bytes[0]===66&&bytes[1]===77;
}
function EditorHeader({base,path,dirty,saving,onClose}:{base:string;path:string;dirty?:boolean;saving?:boolean;onClose:()=>void}){
  return <div className="flex shrink-0 items-center gap-2 border-b bg-muted/30 px-2 py-1">
    <Button variant="ghost" size="sm" className="h-7" disabled={saving} onClick={onClose}><ArrowLeft className="size-3.5"/>Files</Button><FileCode className="size-4 shrink-0 text-primary"/>
    <span className="min-w-0 flex-1 truncate font-mono text-xs" title={path}>{path}{dirty?' •':''}</span>
    <Button variant="ghost" size="icon" className="size-7" asChild><a href={url(withQuery(base+'/download',{path}))} download aria-label="Download file"><Download className="size-4"/></a></Button>
  </div>;
}
function TextEditor({base,path,onClose,onDirtyChange,onBusyChange,onSaved,fullscreen,onToggleFullscreen}:Props){
  const [remote,setRemote]=useState<Content|null>(null),[content,setContent]=useState('');
  const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[conflict,setConflict]=useState(false),[revision,setRevision]=useState(0);
  const [wrap,setWrap]=useState(true),[minimap,setMinimap]=useState(false),[font,setFont]=useState(13),[cursor,setCursor]=useState<FileEditorCursor>({line:1,column:1,selectionLength:0});
  const instance=useRef<editor.IStandaloneCodeEditor|null>(null),busy=useRef(false);
  const name=path.split('/').pop()||path,language=getEditorLanguage(name);
  const dirty=remote!==null&&content!==normalize(remote.content);
  const payload=(remote?.content.startsWith('\uFEFF')?'\uFEFF':'')+(remote?.content.includes('\r\n')?content.replace(/\r\n|\r|\n/g,'\r\n'):content.replace(/\r\n|\r/g,'\n'));
  const size=getTextByteSize(payload);
  useEffect(()=>{onDirtyChange(dirty);},[dirty,onDirtyChange]);
  useEffect(()=>()=>{onDirtyChange(false);onBusyChange(false);},[onDirtyChange,onBusyChange]);
  useEffect(()=>{
    const c=new AbortController();setLoading(true);setError('');setConflict(false);setRemote(null);instance.current=null;
    request<Content>(withQuery(base+'/content',{path}),{signal:c.signal}).then(value=>{if(!c.signal.aborted){if(!value||typeof value.content!=='string'||typeof value.version!=='string')throw new Error('Invalid file response');setRemote(value);setContent(normalize(value.content));}})
      .catch(e=>{if(!c.signal.aborted)setError(errorText(e));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});
    return()=>c.abort();
  },[base,path,revision]);
  const leave=()=>!busy.current&&(!dirty||window.confirm('Discard unsaved file changes?'));
  async function save(){
    if(!dirty||!remote||busy.current||conflict||size>LIMIT)return;
    busy.current=true;setSaving(true);onBusyChange(true);setError('');
    try{
      const saved=await request<Content>(base+'/content',{method:'PUT',body:JSON.stringify({path:remote.path,version:remote.version,content:payload})});
      setRemote(saved);setContent(normalize(saved.content));toast.success('File saved');onSaved();
    }catch(e){if(e instanceof WorkspaceHttpError&&e.status===409)setConflict(true);setError(errorText(e));}
    finally{busy.current=false;setSaving(false);onBusyChange(false);}
  }
  const action=(id:string)=>{void instance.current?.getAction(id)?.run();};
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded border">
    <EditorHeader base={base} path={path} saving={saving} dirty={dirty} onClose={()=>{if(leave())onClose();}}/>
    {error&&<p role="alert" className="shrink-0 px-2 py-1 text-xs text-destructive">{error}</p>}
    {loading?<div className="flex flex-1 items-center justify-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-4 animate-spin"/>Opening file…</div>:remote?<>
      <FileEditorToolbar dirty={dirty} saving={saving} conflict={conflict} readOnly={saving} exceedsLimit={size>LIMIT} language={language} wordWrap={wrap} minimap={minimap} fullscreen={fullscreen} fontSize={font}
        onSave={()=>void save()} onReload={()=>{if(leave())setRevision(v=>v+1);}} onUndo={()=>instance.current?.trigger('toolbar','undo',null)} onRedo={()=>instance.current?.trigger('toolbar','redo',null)} onFind={()=>action('actions.find')} onReplace={()=>action('editor.action.startFindReplaceAction')} onFormat={()=>action('editor.action.formatDocument')} onToggleWordWrap={()=>setWrap(v=>!v)} onToggleMinimap={()=>setMinimap(v=>!v)} onToggleFullscreen={onToggleFullscreen} onIncreaseFontSize={()=>setFont(v=>Math.min(v+1,24))} onDecreaseFontSize={()=>setFont(v=>Math.max(v-1,10))}/>
      {size>LIMIT&&<p className="shrink-0 px-2 py-1 text-xs text-destructive">Editor limit: 1 MiB. Reduce the content before saving.</p>}
      <FileEditor key={revision} content={content} language={language} readOnly={saving} wordWrap={wrap} minimap={minimap} fontSize={font} onChange={setContent} onSave={()=>void save()} onCursorChange={setCursor} onEditorReady={v=>{instance.current=v;}}/>
      <FileEditorStatusBar content={payload} language={language} byteSize={size} dirty={dirty} saving={saving} readOnly={saving} conflict={conflict} cursor={cursor}/>
    </>:<div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">Preview unavailable. Download the file or retry.</div>}
  </section>;
}
function RasterEditor({base,path,onClose,mime}:Props&{mime:string}){
  const [src,setSrc]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  useEffect(()=>{const c=new AbortController();let blobUrl='';requestResponse(withQuery(base+'/preview',{path}),{signal:c.signal}).then(r=>r.arrayBuffer()).then(bytes=>{if(c.signal.aborted)return;if(!matches(new Uint8Array(bytes),mime))throw new Error('File does not match the selected image format');blobUrl=URL.createObjectURL(new Blob([bytes],{type:mime}));setSrc(blobUrl);}).catch(e=>{if(!c.signal.aborted)setError(errorText(e));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});return()=>{c.abort();if(blobUrl)URL.revokeObjectURL(blobUrl);};},[base,path,mime]);
  return <section className="flex min-h-0 flex-1 flex-col rounded border overflow-hidden"><EditorHeader base={base} path={path} onClose={onClose}/>{loading?<div className="flex flex-1 items-center justify-center text-muted-foreground text-xs">Loading image…</div>:error?<p className="p-3 text-xs text-destructive">{error}</p>:src?<ImagePreview src={src} name={path.split('/').pop()||path}/>:null}</section>;
}
export default function OracleFileEditor(props:Props){
  const mime=imageType(props.path);return mime?<RasterEditor {...props} mime={mime}/>:<TextEditor {...props}/>;
}
