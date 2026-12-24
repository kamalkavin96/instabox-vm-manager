import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, FileCode, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { S3CredentialsButton } from '../../shared/S3CredentialsPanel';
import BucketTextEditor from './BucketTextEditor';
import { getEditorLanguage } from '@/features/instabox/filemanager/utils/fileEditor.utils';
import { getFileName, formatBytes } from '../utils/bucket.utils';
import { fileOperation, readFile, downloadFile, type FileTarget, type FileContent } from '../../shared/fileWorkspaceApi';

export default function BucketWorkspaceEditor({target,path,onClose,onSaved,readOnly,onDirtyChange,onBusyChange}:{
  target:FileTarget;path:string;onClose:()=>void;onSaved:()=>void;readOnly:boolean;onDirtyChange:(dirty:boolean)=>void;onBusyChange:(busy:boolean)=>void
}) {
  const [data,setData]=useState<FileContent|null>(null);
  const [draft,setDraft]=useState('');
  const [error,setError]=useState('');
  const [saveError,setSaveError]=useState('');
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [revision,setRevision]=useState(0);
  const active=useRef(true);
  const dirty=data?.kind==='text' && draft!==(data.content??'');
  const busy=useRef(false);
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setError('');setSaveError('');setData(null);setDraft('');
    readFile(target,path,controller.signal).then(value=>{
      if(controller.signal.aborted)return;
      setData(value);setDraft(value.kind==='text'?value.content??'':'');
    }).catch(err=>{if(!controller.signal.aborted)setError(String(err.message||err));})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[target,path,revision]);
  useEffect(()=>{onDirtyChange(!!dirty);},[dirty,onDirtyChange]);
  useEffect(()=>()=>{onDirtyChange(false);onBusyChange(false);},[onDirtyChange,onBusyChange]);
  const save=async()=>{
    if(!data||data.kind!=='text'||!dirty||readOnly||busy.current)return;
    if(new TextEncoder().encode(draft).length>1024*1024){toast.error('Text exceeds 1 MiB');return;}
    busy.current=true;setSaving(true);setSaveError('');onBusyChange(true);
    const content=draft;
    try{
      const result=await fileOperation<{version:string}>(target,{op:'save',path,version:data.version,content});
      if(typeof result?.version!=='string'||!result.version)throw new Error('Save returned no file version. Reload to verify the remote file.');
      if(active.current){setData({...data,content,version:result.version,size:new TextEncoder().encode(content).length});onSaved();toast.success('File saved');}
    }catch(err){if(active.current){const message=err instanceof Error?err.message:'Unable to save file';setSaveError(message);toast.error(message);}}
    finally{busy.current=false;if(active.current){setSaving(false);onBusyChange(false);}}
  };
  const close=()=>{if(!busy.current&&(!dirty||window.confirm('Discard unsaved file changes?')))onClose();};
  return <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border bg-card">
    <div className="flex shrink-0 items-center gap-2 border-b bg-muted/30 px-2 py-1">
      <Button size="sm" variant="ghost" disabled={saving} onClick={close}><ArrowLeft className="size-4"/>Files</Button><FileCode className="size-4 shrink-0 text-blue-500"/>
      <span title={path} className="min-w-0 flex-1 truncate font-mono text-xs">{path}{dirty?' •':''}</span>
      <Button size="sm" variant="outline" disabled={saving} onClick={()=>{if(!dirty||window.confirm('Reload and discard unsaved edits?'))setRevision(v=>v+1);}}>Reload</Button>
      <Button size="sm" variant="outline" disabled={saving} onClick={()=>void downloadFile(target,path).catch(e=>toast.error(e.message))}><Download className="size-4"/>Download</Button>
      {data?.kind==='text'&&!readOnly&&<><S3CredentialsButton accountId={target.accountId} disabled={saving}/><Button size="sm" disabled={!dirty||saving} onClick={()=>void save()} title="Save file (Ctrl/Cmd+S)">{saving?<Loader2 className="size-4 animate-spin"/>:<Save className="size-4"/>}Save</Button></>}
    </div>
    {saveError&&<div role="alert" className="shrink-0 max-h-24 overflow-auto border-b border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">{saveError}</div>}
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      {loading?<div className="grid h-full place-items-center text-sm text-muted-foreground"><Loader2 className="size-6 animate-spin"/></div>:
       error?<div className="p-5 text-sm text-destructive" role="alert">{error}</div>:
       data?.kind==='text'?<BucketTextEditor content={draft} language={getEditorLanguage(getFileName(path))} readOnly={readOnly||saving} onChange={setDraft} onSave={()=>void save()} />:
       data?.kind==='image'&&data.mime&&data.content?<div className="grid h-full place-items-center overflow-auto bg-muted/20 p-4"><img alt={getFileName(path)} src={'data:'+data.mime+';base64,'+data.content} className="max-h-full max-w-full object-contain"/></div>:
       <div className="grid h-full place-items-center p-4 text-center text-sm text-muted-foreground">Binary file. Inline preview is not available. Use Download to retrieve the original.</div>}
    </div>
    <div className="flex shrink-0 items-center gap-3 border-t px-3 py-1 text-xs text-muted-foreground"><span>{readOnly?'Read only':data?.kind==='text'?'UTF-8 · Text editor':'Preview'}</span><span>{data?formatBytes(data.size):'—'}</span>{data?.mode!=null&&<span>Mode {(data.mode&0o777).toString(8).padStart(3,'0')}</span>}<span className="ml-auto">{dirty?'Unsaved changes':'Ctrl/Cmd+S to save'}</span></div>
  </div>;
}
