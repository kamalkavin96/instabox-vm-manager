import {useState,type FormEvent} from 'react';
import {Plus,Pencil,KeyRound,Trash2,Loader2,ShieldCheck} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {toast} from 'sonner';
import {request,message} from './api';
import {useRefresh,Failure} from './shared';
import type {Account} from './types';
export function AccountDialog({account,mode,onDone}:{account?:Account;mode:'create'|'edit'|'rotate'|'remove';onDone?:()=>void}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[name,setName]=useState(''),[tenant,setTenant]=useState(''),[client,setClient]=useState(''),[secret,setSecret]=useState(''),[confirm,setConfirm]=useState(''),[error,setError]=useState<unknown>(null);
 const refresh=useRefresh();const label=mode==='create'?'Add account':mode==='edit'?'Rename':mode==='rotate'?'Rotate secret':'Remove locally';
 const Icon=mode==='create'?Plus:mode==='edit'?Pencil:mode==='rotate'?KeyRound:Trash2;
 function change(v:boolean){if(busy)return;setOpen(v);setName(account?.name??'');setTenant(account?.tenantId??'');setClient(account?.clientId??'');setSecret('');setConfirm('');setError(null);}
 async function submit(e:FormEvent){e.preventDefault();setError(null);setBusy(true);
  try{
   if(mode==='create')await request('/accounts','POST',{name,tenantId:tenant,clientId:client,clientSecret:secret});
   else if(mode==='remove')await request('/accounts/'+account?.id,'DELETE',{confirm});
   else await request('/accounts/'+account?.id,'PATCH',mode==='edit'?{name}:{clientSecret:secret});
   setOpen(false);setSecret('');refresh();toast.success(mode==='remove'?'Disconnected from Cloud Manager':'Account saved');onDone?.();
  }catch(e){setError(e);toast.error(message(e));}finally{setBusy(false);}
 }
 return <Dialog open={open} onOpenChange={change}><DialogTrigger asChild><Button size="sm" variant={mode==='create'?'default':'outline'} className={mode==='remove'?'text-destructive':''}><Icon className="size-4"/>{label}</Button></DialogTrigger><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{label}</DialogTitle><DialogDescription>{mode==='remove'?'Only local configuration and inventory are deleted. Azure resources are not affected.':'Connect a Microsoft Entra service principal. Its Azure RBAC determines accessible subscriptions and operations.'}</DialogDescription></DialogHeader><form className="space-y-3" onSubmit={submit}>{error!==null&&<Failure error={error}/>}
 {(mode==='create'||mode==='edit')&&<div className="space-y-1"><Label htmlFor="az-account-name">Account name</Label><Input id="az-account-name" required maxLength={180} value={name} onChange={e=>setName(e.target.value)}/></div>}
 {mode==='create'&&<><div className="space-y-1"><Label htmlFor="az-tenant">Directory (tenant) ID</Label><Input id="az-tenant" required value={tenant} onChange={e=>setTenant(e.target.value)} placeholder="Tenant GUID"/></div><div className="space-y-1"><Label htmlFor="az-client">Application (client) ID</Label><Input id="az-client" required value={client} onChange={e=>setClient(e.target.value)} placeholder="Client GUID"/></div></>}
 {(mode==='create'||mode==='rotate')&&<div className="space-y-1"><Label htmlFor="az-secret">Client secret value</Label><Input id="az-secret" type="password" autoComplete="new-password" required value={secret} onChange={e=>setSecret(e.target.value)}/><a href="https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade" target="_blank" rel="noreferrer" className="text-xs text-primary underline">Microsoft Entra app registrations</a></div>}
 {mode==='remove'&&<div className="space-y-1"><Label htmlFor="az-confirm">Type {account?.name} to confirm</Label><Input id="az-confirm" required value={confirm} onChange={e=>setConfirm(e.target.value)}/></div>}
 <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={()=>change(false)}>Cancel</Button><Button type="submit" variant={mode==='remove'?'destructive':'default'} disabled={busy||(mode==='remove'&&confirm!==account?.name)}>{busy&&<Loader2 className="size-4 animate-spin"/>}{mode==='remove'?'Remove':'Save'}</Button></DialogFooter></form></DialogContent></Dialog>;
}
export function Verify({id}:{id:string}){const [busy,setBusy]=useState(false);const refresh=useRefresh();async function run(){setBusy(true);try{await request('/accounts/'+id+'/verify','POST');refresh();toast.success('Credentials verified');}catch(e){toast.error(message(e));}finally{setBusy(false);}}return <Button size="sm" variant="outline" disabled={busy} onClick={()=>void run()}>{busy?<Loader2 className="size-4 animate-spin"/>:<ShieldCheck className="size-4"/>}Verify</Button>;}
