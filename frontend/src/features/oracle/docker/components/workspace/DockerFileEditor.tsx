import { useEffect, useRef, useState } from 'react';
import type { editor } from 'monaco-editor';
import { ArrowLeft, Download, FileCode, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import ImagePreview from '@/features/instabox/filemanager/components/preview/ImagePreview';
import FileEditor from '@/features/instabox/filemanager/components/editor/FileEditor';
import type { FileEditorCursor } from '@/features/instabox/filemanager/components/editor/FileEditor';
import FileEditorToolbar from '@/features/instabox/filemanager/components/editor/FileEditorToolbar';
import FileEditorStatusBar from '@/features/instabox/filemanager/components/editor/FileEditorStatusBar';
import { getEditorLanguage, getTextByteSize } from '@/features/instabox/filemanager/utils/fileEditor.utils';
import { saveFileBlob } from '@/features/instabox/filemanager/utils/fileManager.utils';
import { readDockerFile, writeDockerFile } from '../../services/dockerWorkspaceApi';
import type { DockerFileTarget } from '../../services/dockerWorkspaceApi';
import { getDockerError } from '../../utils/docker.utils';

const LIMIT=256*1024;
function decode(bytes:ArrayBuffer){
  const raw=new Uint8Array(bytes);
  const bom=raw[0]===239&&raw[1]===187&&raw[2]===191;
  let value:string;
  try{value=new TextDecoder('utf-8',{fatal:true}).decode(raw);}catch{throw new Error('Binary or non-UTF-8 file. Use Download instead.');}
  if(value.includes('\0'))throw new Error('Binary file. Use Download instead.');
  return {text:value.replace(/\r\n|\r/g,'\n'),bom,crlf:value.includes('\r\n'),raw:value};
}
function DockerTextEditor({target,path,onClose,onDirtyChange,onSaved,fullscreen,onToggleFullscreen}:{target:DockerFileTarget;path:string;onClose:()=>void;onDirtyChange:(dirty:boolean)=>void;onSaved:()=>void;fullscreen:boolean;onToggleFullscreen:()=>void}){
  const {tenancyId,machineId,kind,id}=target;
  const name=path.split('/').pop()||path;
  const language=getEditorLanguage(name);
  const [content,setContent]=useState(''),[original,setOriginal]=useState<ReturnType<typeof decode>|null>(null);
  const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState('');
  const [conflict,setConflict]=useState(false),[revision,setRevision]=useState(0);
  const [wrap,setWrap]=useState(true),[minimap,setMinimap]=useState(false),[fontSize,setFontSize]=useState(13);
  const [cursor,setCursor]=useState<FileEditorCursor>({line:1,column:1,selectionLength:0});
  const instance=useRef<editor.IStandaloneCodeEditor|null>(null);
  const busy=useRef(false);
  const dirty=original!==null&&content!==original.text;
  const saveText=original?.crlf?content.replace(/\r\n|\r|\n/g,'\r\n'):content.replace(/\r\n|\r/g,'\n');
  const payload=(original?.bom?'\uFEFF':'')+saveText;
  const byteSize=getTextByteSize(payload);
  useEffect(()=>{onDirtyChange(dirty||saving);},[dirty,saving,onDirtyChange]);
  useEffect(()=>()=>onDirtyChange(false),[onDirtyChange]);
  useEffect(()=>{
    const c=new AbortController();setLoading(true);setError('');setConflict(false);setOriginal(null);instance.current=null;
    readDockerFile({tenancyId,machineId,kind,id},path,true,c.signal).then(bytes=>{
      if(c.signal.aborted)return;
      if(bytes.byteLength>LIMIT)throw new Error('File exceeds the 256 KiB editor limit.');
      const value=decode(bytes);setContent(value.text);setOriginal(value);
    }).catch(e=>{if(!c.signal.aborted)setError(getDockerError(e,'Cannot preview this file. Download it instead.'));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});
    return()=>c.abort();
  },[tenancyId,machineId,kind,id,path,revision]);
  const canLeave=()=>!busy.current&&(!dirty||window.confirm('Discard unsaved changes?'));
  async function save(){
    if(!original||!dirty||busy.current||conflict||byteSize>LIMIT)return;
    busy.current=true;setSaving(true);setError('');
    try{
      // Best-effort check: the Docker API does not expose atomic conditional writes.
      const current=decode(await readDockerFile(target,path,true));
      if(current.raw!==original.raw||current.bom!==original.bom){setConflict(true);setError('File changed on the container. Reload it before saving.');return;}
      await writeDockerFile(target,path,new Blob([payload]),true);
      setOriginal(decode(new TextEncoder().encode(payload).buffer));toast.success('File saved');onSaved();
    }catch(e){setError(getDockerError(e,'Unable to save file.'));}
    finally{busy.current=false;setSaving(false);}
  }
  async function download(){try{saveFileBlob(new Blob([await readDockerFile(target,path)]),name);}catch(e){toast.error(getDockerError(e,'Download failed.'));}}
  const action=(name:string)=>{void instance.current?.getAction(name)?.run();};
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-md border">
    <div className="flex shrink-0 items-center gap-2 border-b bg-muted/30 px-2 py-1">
      <Button variant="ghost" size="sm" className="h-7" disabled={saving} onClick={()=>{if(canLeave())onClose();}}><ArrowLeft className="size-3.5"/>Files</Button>
      <FileCode className="size-4 shrink-0 text-primary"/><span className="min-w-0 flex-1 truncate font-mono text-xs" title={path}>{path}{dirty?' •':''}</span>
      <Button variant="ghost" size="icon" className="size-7" title="Download remote file" aria-label="Download remote file" disabled={saving} onClick={()=>void download()}><Download className="size-4"/></Button>
    </div>
    {error&&<p role="alert" className="shrink-0 border-b bg-destructive/5 px-2 py-1.5 text-xs text-destructive">{error}</p>}
    {loading?<div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin"/>Opening file…</div>:original?<>
      <FileEditorToolbar dirty={dirty} saving={saving} readOnly={saving} conflict={conflict} exceedsLimit={byteSize>LIMIT} language={language} wordWrap={wrap} minimap={minimap} fullscreen={fullscreen} fontSize={fontSize}
        onSave={()=>void save()} onReload={()=>{if(canLeave())setRevision(n=>n+1);}} onUndo={()=>instance.current?.trigger('toolbar','undo',null)} onRedo={()=>instance.current?.trigger('toolbar','redo',null)}
        onFind={()=>action('actions.find')} onReplace={()=>action('editor.action.startFindReplaceAction')} onFormat={()=>action('editor.action.formatDocument')}
        onToggleWordWrap={()=>setWrap(v=>!v)} onToggleMinimap={()=>setMinimap(v=>!v)} onToggleFullscreen={onToggleFullscreen} onIncreaseFontSize={()=>setFontSize(v=>Math.min(24,v+1))} onDecreaseFontSize={()=>setFontSize(v=>Math.max(10,v-1))}/>
      {byteSize>LIMIT&&<p className="px-2 py-1 text-xs text-destructive">File exceeds the 256 KiB editor limit. Reduce the text before saving.</p>}
      <FileEditor key={revision} content={content} language={language} readOnly={saving} wordWrap={wrap} minimap={minimap} fontSize={fontSize} onChange={setContent} onSave={()=>void save()} onCursorChange={setCursor} onEditorReady={v=>{instance.current=v;}}/>
      <FileEditorStatusBar content={saveText} language={language} byteSize={byteSize} dirty={dirty} saving={saving} readOnly={saving} conflict={conflict} cursor={cursor}/>
    </>:<div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-muted-foreground"><span>Text preview unavailable.</span><Button size="sm" variant="outline" onClick={()=>setRevision(n=>n+1)}>Retry</Button></div>}
  </section>;
}

const imageMime:Record<string,string>={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',bmp:'image/bmp'};
function matchingImage(bytes:Uint8Array,mime:string){
  return mime==='image/png'?bytes.length>=8&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n):
    mime==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:
    mime==='image/gif'?String.fromCharCode(...bytes.slice(0,6)).match(/^GIF8[79]a$/)!==null:
    mime==='image/webp'?String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP':
    mime==='image/bmp'?bytes[0]===66&&bytes[1]===77:false;
}
type Props=Parameters<typeof DockerTextEditor>[0];
function DockerImageEditor({target,path,onClose,mime}:{target:DockerFileTarget;path:string;onClose:()=>void;mime:string}){
  const {tenancyId,machineId,kind,id}=target;
  const [src,setSrc]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  const name=path.split('/').pop()||path;
  useEffect(()=>{
    const c=new AbortController();let url='';
    readDockerFile({tenancyId,machineId,kind,id},path,false,c.signal).then(bytes=>{
      if(c.signal.aborted)return;
      if(!matchingImage(new Uint8Array(bytes),mime))throw new Error('File does not match a supported raster image format.');
      url=URL.createObjectURL(new Blob([bytes],{type:mime}));setSrc(url);
    }).catch(e=>{if(!c.signal.aborted)setError(getDockerError(e,'Image preview unavailable.'));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});
    return()=>{c.abort();if(url)URL.revokeObjectURL(url);};
  },[tenancyId,machineId,kind,id,path,mime]);
  return <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border">
    <div className="flex shrink-0 items-center gap-2 border-b px-2 py-1">
      <Button size="sm" variant="ghost" className="h-7" onClick={onClose}><ArrowLeft className="size-4"/>Files</Button>
      <span className="min-w-0 flex-1 truncate text-xs font-mono" title={path}>{path}</span>
      <Button size="icon" variant="ghost" className="size-7" aria-label="Download image" onClick={()=>{void readDockerFile(target,path).then(bytes=>saveFileBlob(new Blob([bytes]),name)).catch(e=>toast.error(getDockerError(e,'Download failed.')));}}><Download className="size-4"/></Button>
    </div>
    {loading?<div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">Loading image…</div>:error?<p role="alert" className="p-3 text-xs text-destructive">{error}</p>:src?<ImagePreview src={src} name={name}/>:null}
  </section>;
}
export default function DockerFileEditor(props:Props){
  const extension=props.path.split('.').pop()?.toLowerCase()??'';
  const mime=Object.prototype.hasOwnProperty.call(imageMime,extension)?imageMime[extension]:undefined;
  return mime?<DockerImageEditor target={props.target} path={props.path} onClose={props.onClose} mime={mime}/>:<DockerTextEditor {...props}/>;
}
