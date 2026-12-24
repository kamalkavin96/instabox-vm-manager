import { useEffect, useMemo, useRef, useState } from 'react';
import { Database, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { listMounts, type BucketMount, type FileTarget } from '../../shared/fileWorkspaceApi';
import BucketFileExplorer from '../../buckets/components/BucketFileExplorer';

const key=(m:BucketMount)=>JSON.stringify([m.mountPath,m.bucketId,m.root,m.readOnly]);
export default function SpaceBucketFiles({accountId,owner,spaceName,active=true}:{accountId:string;owner:string;spaceName:string;active?:boolean}){
  const [mounts,setMounts]=useState<BucketMount[]>([]);
  const [selected,setSelected]=useState('');
  const [revision,setRevision]=useState(0);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [locked,setLocked]=useState(false);
  const lockedRef=useRef(false); const selectedRef=useRef('');
  lockedRef.current=locked; selectedRef.current=selected;
  useEffect(()=>{
    if(!active)return;
    const controller=new AbortController();
    setLoading(true);setError('');
    listMounts(accountId,owner,spaceName,controller.signal).then(result=>{
      if(controller.signal.aborted)return;
      if(lockedRef.current&&!result.some(m=>m.available&&key(m)===selectedRef.current)){
        setError('The attached mount changed. Close the file editor and refresh mounts before continuing.');
        return;
      }
      setMounts(old=>result.map(m=>old.find(existing=>key(existing)===key(m)&&existing.available===m.available&&existing.reason===m.reason)??m));
      setSelected(old=>result.some(m=>m.available&&key(m)===old)?old:result.find(m=>m.available)?key(result.find(m=>m.available)!):'');
    }).catch(err=>{if(!controller.signal.aborted)setError(err instanceof Error?err.message:'Unable to load Space mounts');})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[accountId,owner,spaceName,revision,active]);
  const mount=mounts.find(m=>key(m)===selected&&m.available);
  const target=useMemo<FileTarget>(()=>({scope:'space',accountId,owner,name:spaceName,mount}),[accountId,owner,spaceName,mount]);
  return <div className="min-w-0 space-y-2">
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-2">
      <Database className="size-4 text-violet-500"/><span className="text-sm font-medium">Attached bucket</span>
      <select aria-label="Attached bucket" className="min-w-0 max-w-full flex-1 rounded border bg-background px-2 py-1 text-sm" value={selected} disabled={loading||locked} onChange={e=>setSelected(e.target.value)}>
        {!mount&&<option value="">Select a bucket</option>}
        {mounts.map((m,i)=><option key={i} value={key(m)} disabled={!m.available}>{m.available?m.bucketId:'Unavailable bucket'} → {m.mountPath}{m.root?' · /'+m.root:''}{m.readOnly?' · Read only':' · Read/write'}{m.reason?' · '+m.reason:''}</option>)}
      </select>
      {mount&&<Badge variant="outline">{mount.readOnly?'Read only':'Read/write'}</Badge>}
      <Button size="sm" variant="outline" disabled={loading||locked} onClick={()=>setRevision(v=>v+1)}><RefreshCw className={'size-4 '+(loading?'animate-spin':'')}/>Refresh mounts</Button>
    </div>
    {error&&<div role="alert" className="rounded border p-3 text-sm text-destructive">{error} <button disabled={loading||locked} className="underline" onClick={()=>setRevision(v=>v+1)}>Retry</button></div>}
    {loading&&!mount?<div className="rounded border p-4 text-sm text-muted-foreground">Checking Space storage…</div>:
      !mount?!error&&<div className="rounded border p-6 text-sm text-muted-foreground">{mounts.length?'The Space has storage mounts, but their bucket sources are not available with this token.':'This Space has no attached storage bucket.'} Repository files remain in Files &amp; revisions.</div>:
      <BucketFileExplorer key={selected} target={target} identifier={{accountId,owner:mount.bucketId.split('/')[0],bucketName:mount.bucketId.split('/')[1]}} bucketUri={'hf://buckets/'+mount.bucketId+(mount.root?'/'+mount.root:'')} onLockedChange={setLocked}/>}
  </div>;
}
