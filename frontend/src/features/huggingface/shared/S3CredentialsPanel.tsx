import { authFetch } from '@/features/auth/api/authTransport';
import { useEffect, useState } from 'react';
import { ExternalLink, KeyRound, Loader2, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { API_BASE_URL } from '@/config/apiConfig';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface Status { configured:boolean; encryptionReady:boolean; accessKeyHint?:string; updatedAt?:string }
async function request<T>(accountId:string,method='GET',action='',body?:unknown,signal?:AbortSignal):Promise<T>{
  const response=await authFetch(API_BASE_URL+'/huggingface/accounts/'+encodeURIComponent(accountId)+'/s3-credentials'+action,
    {method,cache:'no-store',signal,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  const result=await response.json().catch(()=>null);
  if(!response.ok)throw new Error(result?.message||result?.detail||'S3 request failed (HTTP '+response.status+')');
  return result as T;
}
const message=(err:unknown)=>err instanceof Error?err.message:'S3 request failed';
export default function S3CredentialsPanel({accountId}:{accountId:string}){
  const [status,setStatus]=useState<Status|null>(null);
  const [key,setKey]=useState('');
  const [secret,setSecret]=useState('');
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setError('');setStatus(null);setKey('');setSecret('');
    request<Status>(accountId,'GET','',undefined,controller.signal)
      .then(value=>{if(!controller.signal.aborted)setStatus(value);})
      .catch(err=>{if(!controller.signal.aborted)setError(message(err));})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[accountId,revision]);
  const run=async(action:'save'|'remove'|'test')=>{
    if(busy)return;
    if(action==='remove'&&!window.confirm('Remove stored S3 credentials? Native REST file browsing, copy and delete will remain available.'))return;
    setBusy(true);setError('');
    try{
      if(action==='save'){
        setStatus(await request<Status>(accountId,'PUT','',{accessKeyId:key.trim(),secretAccessKey:secret.trim()}));
        setKey('');setSecret('');toast.success('S3 credentials saved');
      }else if(action==='remove'){
        await request(accountId,'DELETE');setKey('');setSecret('');
        setRevision(v=>v+1);toast.success('S3 credentials removed');
      }else{
        const result=await request<{message:string}>(accountId,'POST','/test');
        toast.success(result.message);
      }
    }catch(err){setError(message(err));}
    finally{setBusy(false);}
  };
  return <section className="min-w-0 space-y-3 rounded-lg border bg-card p-4">
    <div className="flex flex-wrap items-center gap-2">
      <ShieldCheck className="size-5 text-emerald-500"/><span className="font-medium text-sm">Bucket REST credentials</span>
      <Badge variant="outline">{loading?'Checking…':status?.configured?'Configured':'Not configured'}</Badge>
      {status?.configured&&<span className="text-xs font-mono text-muted-foreground">{status.accessKeyHint}</span>}
      <Button size="icon" variant="ghost" className="ml-auto size-8" disabled={busy||loading} title="Refresh credentials" aria-label="Refresh credentials" onClick={()=>setRevision(v=>v+1)}><RefreshCw className={'size-4 '+(loading?'animate-spin':'')}/></Button>
    </div>
    <p className="text-sm text-muted-foreground">Hugging Face S3 keys are required for file creation, uploads and saving edits. Copy, cut, paste and delete use the existing Hub token.</p>
    <a className="inline-flex items-center gap-1 text-sm text-primary underline" href="https://huggingface.co/settings/tokens" target="_blank" rel="noreferrer">Generate S3 keys in Hugging Face <ExternalLink className="size-3.5"/></a>
    {status&&!status.encryptionReady&&<p role="alert" className="rounded border border-amber-500/30 p-2 text-xs text-amber-600 dark:text-amber-400">The backend encryption key is not configured. Set HUGGINGFACE_S3_ENCRYPTION_KEY and restart the backend.</p>}
    {error&&<p role="alert" className="rounded border border-destructive/30 p-2 text-sm text-destructive">{error}</p>}
    <form autoComplete="off" className="space-y-3" onSubmit={e=>{e.preventDefault();void run('save');}}>
      <label className="block space-y-1 text-sm"><span>Access key ID</span><Input autoComplete="off" spellCheck={false} value={key} onChange={e=>setKey(e.target.value)} placeholder="HFAK…" disabled={busy||loading}/></label>
      <label className="block space-y-1 text-sm"><span>Secret access key</span><Input type="password" autoComplete="new-password" value={secret} onChange={e=>setSecret(e.target.value)} placeholder={status?.configured?'Enter new secret to replace':'S3 secret key'} disabled={busy||loading}/></label>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy||loading||!status?.encryptionReady||!key.trim()||!secret.trim()}>{busy?<Loader2 className="size-4 animate-spin"/>:<KeyRound className="size-4"/>} {status?.configured?'Replace credentials':'Save credentials'}</Button>
        {status?.configured&&<><Button type="button" variant="outline" disabled={busy||loading||!status.encryptionReady} onClick={()=>void run('test')}>Test connection</Button><Button type="button" variant="outline" className="text-destructive" disabled={busy||loading} onClick={()=>void run('remove')}><Trash2 className="size-4"/>Remove</Button></>}
      </div>
    </form>
  </section>;
}
export function S3CredentialsButton({accountId,disabled=false}:{accountId:string;disabled?:boolean}){
  const [open,setOpen]=useState(false);
  return <><Button size="sm" variant="outline" disabled={disabled} onClick={()=>setOpen(true)} title="Configure S3 credentials"><KeyRound className="size-4"/> S3</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Bucket write credentials</DialogTitle><DialogDescription>Configure REST access for the selected Hugging Face account.</DialogDescription></DialogHeader>{open&&<S3CredentialsPanel accountId={accountId}/>}</DialogContent></Dialog></>;
}
