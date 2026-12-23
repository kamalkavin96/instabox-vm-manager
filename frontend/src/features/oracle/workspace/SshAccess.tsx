import { useState, type ReactNode } from 'react';
import { KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { request, errorText, vmPath } from './api';
import { useRequest } from './useRequest';

type Config = {configured:boolean;username:string;fingerprint:string;port:number;privateAddress:boolean};
export function WorkspaceError({message,retry}:{message:string;retry?:()=>void}) {
  return <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/30 p-3 text-sm"><span className="text-destructive">{message}</span>{retry&&<Button size="sm" className="h-7" variant="outline" onClick={retry}>Retry</Button>}</div>;
}
function CredentialsDialog({path,config,close,saved}:{path:string;config:Config;close:()=>void;saved:()=>void}) {
  const [username,setUsername]=useState(config.username||'opc');
  const [password,setPassword]=useState('');
  const [port,setPort]=useState(config.port||22);
  const [fingerprint,setFingerprint]=useState(config.fingerprint||'');
  const [privateAddress,setPrivateAddress]=useState(config.privateAddress);
  const [busy,setBusy]=useState(false);
  async function save(e:React.FormEvent) {
    e.preventDefault();setBusy(true);
    try {await request(path,{method:'PUT',body:JSON.stringify({username,password,port,fingerprint,privateAddress})});setPassword('');saved();close();toast.success('SSH configuration saved');}
    catch(e){toast.error(errorText(e));}finally{setBusy(false);}
  }
  return <Dialog open onOpenChange={open=>{if(!open&&!busy)close();}}><DialogContent>
    <DialogHeader><DialogTitle>SSH configuration</DialogTitle><DialogDescription>Use a Linux login and the SHA256 fingerprint verified through your trusted console. Password authentication must already be enabled on the VM.</DialogDescription></DialogHeader>
    <form className="space-y-3" onSubmit={save}>
      <label className="block text-xs">Username<Input required value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username"/></label>
      <label className="block text-xs">Password<Input required type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password"/></label>
      <label className="block text-xs">Port<Input required type="number" min={1} max={65535} value={port} onChange={e=>setPort(Number(e.target.value))}/></label>
      <label className="block text-xs">Host key fingerprint<Input required value={fingerprint} onChange={e=>setFingerprint(e.target.value)} placeholder="SHA256:…"/></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={privateAddress} onChange={e=>setPrivateAddress(e.target.checked)}/>Use private IP (backend must have network access)</label>
      <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={close}>Cancel</Button><Button disabled={busy}>{busy?'Saving…':'Save credentials'}</Button></DialogFooter>
    </form>
  </DialogContent></Dialog>;
}
export default function SshAccess({tenancyId,instanceId,children,compact=false,canChange}:{tenancyId:string;instanceId:string;children?:ReactNode;compact?:boolean;canChange?:()=>boolean}) {
  const path=vmPath(tenancyId,instanceId)+'/ssh';
  const state=useRequest<Config>(path);
  const [editing,setEditing]=useState(false);
  const [busy,setBusy]=useState(false);
  async function operation(remove:boolean){
    if(canChange&&!canChange())return;
    if(remove&&!window.confirm('Remove stored SSH credentials? Existing sessions should be closed separately.'))return;
    setBusy(true);try{await request(remove?path:path+'/test',{method:remove?'DELETE':'POST'});toast.success(remove?'Credentials removed':'SSH connection verified');state.refresh();}catch(e){toast.error(errorText(e));}finally{setBusy(false);}
  }
  if(state.error&&!state.data)return <WorkspaceError message={state.error} retry={state.refresh}/>;
  if(!state.data)return <p className="flex gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin"/>Checking SSH configuration…</p>;
  const c=state.data;
  return <div className={compact?"flex min-h-0 min-w-0 flex-1 flex-col gap-1 overflow-hidden":"space-y-3"}>
    <div className="flex shrink-0 flex-wrap items-center gap-2 rounded-md border px-2 py-1">
      {c.configured?<ShieldCheck className="size-4 text-emerald-600"/>:<KeyRound className="size-4 text-amber-500"/>}
      <span className="mr-auto text-xs">{c.configured?`${c.username} · ${c.privateAddress?'Private':'Public'} IP · port ${c.port}`:'SSH credentials not configured'}</span>
      <Button size="sm" className="h-7" variant="outline" onClick={()=>{if(!canChange||canChange())setEditing(true);}}>{c.configured?'Edit credentials':'Add credentials'}</Button>
      {c.configured&&<><Button size="sm" className="h-7" variant="outline" disabled={busy} onClick={()=>void operation(false)}>Test</Button><Button size="sm" className="h-7" variant="ghost" disabled={busy} onClick={()=>void operation(true)}>Remove</Button></>}
    </div>
    {editing&&<CredentialsDialog path={path} config={c} close={()=>setEditing(false)} saved={state.refresh}/>}
    {c.configured&&children}
  </div>;
}
