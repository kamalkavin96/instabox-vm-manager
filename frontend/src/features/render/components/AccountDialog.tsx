import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter } from '@/components/ui/dialog';
import { KeyRound,Plus,Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { renderRequest,errorMessage } from '../common/api';
import type { SyncRun } from '../common/types';
import { Field,useRefreshRender } from './shared';

export default function AccountDialog({accountId}:{accountId?:string}){
  const [open,setOpen]=useState(false);
  return <><Button size="sm" onClick={()=>setOpen(true)}>{accountId?<KeyRound size={15}/>:<Plus size={15}/>} {accountId?'Add / rotate API key':'Add account'}</Button>{open&&<Form accountId={accountId} close={()=>setOpen(false)}/>}</>;
}
function Form({accountId,close}:{accountId?:string;close:()=>void}){
  const [key,setKey]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const refresh=useRefreshRender();
  const submit=async()=>{setBusy(true);setError('');try{
    if(accountId){await renderRequest('/accounts/'+accountId+'/credentials','POST',{apiKey:key.trim()});try{await renderRequest<SyncRun>('/accounts/'+accountId+'/sync','POST');}catch(e){toast.error('Key saved; '+errorMessage(e));}}
    else await renderRequest('/accounts','POST',{apiKey:key.trim()});
    toast.success('Account connected; check synchronization status');setKey('');refresh();close();
  }catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <Dialog open onOpenChange={v=>{if(!v&&!busy)close();}}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{accountId?'Add or rotate workspace key':'Connect Render account'}</DialogTitle><DialogDescription>API keys are workspace-scoped. Add additional keys to connect more workspaces under the same Render user.</DialogDescription></DialogHeader><form className="space-y-4" onSubmit={e=>{e.preventDefault();void submit();}}>
    <Field label="Render API key"><Input type="password" autoComplete="off" value={key} onChange={e=>setKey(e.target.value)} required/></Field>
    <a href="https://render.com/docs/api-keys" className="text-sm text-primary underline" target="_blank" rel="noreferrer">How to generate a Render API key</a>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={close}>Cancel</Button><Button disabled={busy||!key.trim()} type="submit">{busy&&<Loader2 className="animate-spin" size={15}/>}Validate and save</Button></DialogFooter>
  </form></DialogContent></Dialog>;
}
