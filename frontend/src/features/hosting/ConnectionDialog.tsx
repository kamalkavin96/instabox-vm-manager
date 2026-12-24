import {useState,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {Plus,Pencil,KeyRound,Trash2,Loader2} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {toast} from 'sonner';
import {useGetAwsAccountsQuery} from '@/features/aws/accounts/api/awsAccountApi';
import {request,message} from './api';
import {control,useRefresh,Failure} from './shared';
import type {Provider,Account,Scope} from './types';

type Props={provider:Provider;mode:'create'|'rename'|'connect'|'rotate'|'unlink-account'|'unlink-scope';account?:Account;scope?:Scope;onDone?:()=>void};
export function ConnectionDialog({provider,mode,account,scope,onDone}:Props){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[name,setName]=useState(''),[region,setRegion]=useState(''),[token,setToken]=useState(''),[awsId,setAwsId]=useState(''),[confirm,setConfirm]=useState(''),[error,setError]=useState<unknown>(null);
 const aws=useGetAwsAccountsQuery(undefined,{skip:provider!=='amplify'||mode!=='create'||!open});
 const refresh=useRefresh(provider); const unlink=mode.startsWith('unlink');
 const label=mode==='create'?'Add account':mode==='rename'?'Rename':mode==='connect'?(provider==='amplify'?'Add region':'Connect organization'):mode==='rotate'?'Rotate token':'Remove locally';
 const Icon=unlink?Trash2:mode==='rename'?Pencil:mode==='rotate'?KeyRound:Plus;
 function change(v:boolean){if(busy)return;setOpen(v);if(v){setName(account?.name??'');setRegion('');setToken('');setAwsId('');setConfirm('');setError(null);}else setToken('');}
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError(null);
  try{
   if(mode==='create')await request(provider,'/accounts','POST',provider==='amplify'?{name,awsAccountId:Number(awsId),region}:{name,token});
   if(mode==='rename')await request(provider,'/accounts/'+account?.id,'PATCH',{name});
   if(mode==='connect')await request(provider,'/accounts/'+account?.id+'/scopes','POST',provider==='amplify'?{region}:{token});
   if(mode==='rotate')await request(provider,'/scopes/'+scope?.id+'/credential','PUT',{token});
   if(unlink)await request(provider,mode==='unlink-account'?'/accounts/'+account?.id:'/scopes/'+scope?.id,'DELETE',{confirm});
   refresh();setOpen(false);setToken('');toast.success(unlink?'Removed from Cloud Manager':'Saved');onDone?.();
  }catch(e){setError(e);toast.error(message(e));}finally{setBusy(false);}
 }
 return <Dialog open={open} onOpenChange={change}><DialogTrigger asChild><Button size="sm" variant={mode==='create'||mode==='connect'?'default':'outline'} className={unlink?'text-destructive':''}><Icon className="size-4"/>{label}</Button></DialogTrigger><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{label}</DialogTitle><DialogDescription>{unlink?'Removes saved configuration and inventory only. Remote resources are not deleted.':provider==='amplify'?'Uses your configured AWS account credentials.':'Koyeb tokens are scoped to an organization and encrypted at rest.'}</DialogDescription></DialogHeader>
 <form onSubmit={submit} className="space-y-4">
 {error!==null&&<Failure error={error}/>}
 {(mode==='create'||mode==='rename')&&<div className="space-y-1"><Label htmlFor="hosting-name">Account name {mode==='create'?'(optional)':''}</Label><Input id="hosting-name" maxLength={180} value={name} required={mode==='rename'} onChange={e=>setName(e.target.value)}/></div>}
 {mode==='create'&&provider==='amplify'&&<div className="space-y-2"><Label htmlFor="hosting-aws">AWS account</Label><select id="hosting-aws" className={control+' w-full'} required value={awsId} onChange={e=>{setAwsId(e.target.value);setRegion(aws.data?.find(a=>a.id===Number(e.target.value))?.defaultRegion??'');}}><option value="">Select existing AWS account</option>{aws.data?.map(a=><option key={a.id} value={a.id}>{a.accountName} · {a.accountNumber}</option>)}</select>{aws.isError&&<Failure error={aws.error} retry={()=>void aws.refetch()}/>}<Link to="/aws/accounts" className="text-xs text-primary underline">Manage AWS accounts</Link></div>}
 {provider==='amplify'&&(mode==='create'||mode==='connect')&&<div className="space-y-1"><Label htmlFor="hosting-region">AWS region</Label><Input id="hosting-region" placeholder="us-east-1" value={region} required={mode==='connect'} onChange={e=>setRegion(e.target.value)}/><p className="text-xs text-muted-foreground">Use a region that supports Amplify Hosting.</p></div>}
 {provider==='koyeb'&&['create','connect','rotate'].includes(mode)&&<div className="space-y-1"><Label htmlFor="hosting-token">Organization API token</Label><Input id="hosting-token" type="password" autoComplete="new-password" required value={token} onChange={e=>setToken(e.target.value)}/><a href="https://app.koyeb.com/settings/api" target="_blank" rel="noreferrer" className="text-xs text-primary underline">Koyeb API tokens</a></div>}
 {unlink&&<div className="space-y-1"><Label htmlFor="hosting-confirm">Type {scope?.name??account?.name} to confirm</Label><Input id="hosting-confirm" value={confirm} onChange={e=>setConfirm(e.target.value)} required/></div>}
 <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={()=>change(false)}>Cancel</Button><Button type="submit" disabled={busy||(unlink&&confirm!==(scope?.name??account?.name))} variant={unlink?'destructive':'default'}>{busy&&<Loader2 className="size-4 animate-spin"/>}{unlink?'Remove':'Save'}</Button></DialogFooter></form></DialogContent></Dialog>;
}
