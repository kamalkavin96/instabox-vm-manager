import { useState } from 'react';
import { Link,useNavigate,useParams } from 'react-router-dom';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter } from '@/components/ui/dialog';
import { Tabs,TabsList,TabsTrigger,TabsContent } from '@/components/ui/tabs';
import { KeyRound,Trash2,Loader2,CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useGetRenderAccountQuery,useGetRenderOptionsQuery,useGetRenderCredentialsQuery,useGetRenderSyncRunsQuery,renderRequest,errorMessage } from '../common/api';
import type { RenderAccount } from '../common/types';
import { date } from '../common/types';
import { Loading,Failure,Status,CopyText,Stat,DashboardLink,SyncButton,useRefreshRender,Field,RunsTable,panelClass,Empty,DetailRow,LabelIcon,tabListClass,tabClass } from '../components/shared';
import { ResourceInventory } from '../components/ResourceInventory';
import AccountDialog from '../components/AccountDialog';
export default function AccountDetailsPage(){
  const {id=''}=useParams<{id:string}>();
  const {data:a,isLoading,error,refetch}=useGetRenderAccountQuery(id,{skip:!id});
  if(isLoading)return <Loading/>;
  if(error||!a)return <Failure error={error||new Error('Account not found')} retry={()=>void refetch()}/>;
  return <AccountContent key={id} account={a}/>;
}
function AccountContent({account:a}:{account:RenderAccount}){
  const [tab,setTab]=useState('overview');
  const [remove,setRemove]=useState(false);
  const {data:options=[]}=useGetRenderOptionsQuery();
  const {data:creds=[],error:credentialError}=useGetRenderCredentialsQuery(a.id);
  const {data:runs=[]}=useGetRenderSyncRunsQuery(a.id);
  const scope={accountId:a.id};
  const resources=options.filter(r=>r.accountId===a.id);
  const [busy,setBusy]=useState(false);
  const [validation,setValidation]=useState<{ownerId:string;status:string;message?:string}[]>([]);
  const refresh=useRefreshRender();
  const update=async(enabled:boolean)=>{setBusy(true);try{await renderRequest('/accounts/'+a.id,'PATCH',{enabled});refresh();toast.success('Account updated');}catch(e){toast.error(errorMessage(e));}finally{setBusy(false);}};
  const validate=async()=>{setBusy(true);try{setValidation(await renderRequest<{ownerId:string;status:string;message?:string}[]>('/accounts/'+a.id+'/validate','POST'));}catch(e){toast.error(errorMessage(e));}finally{setBusy(false);}};
  return <div className="space-y-4"><AppPageHeader title={a.name} breadcrumb={<><Link to="/render/accounts">Render / Accounts</Link> / {a.name}</>} icon={<KeyRound/>} badge={<Status value={a.enabled?'ACTIVE':'DISABLED'}/>} subtitle={a.email||a.userId||'Render account'} actions={<div className="flex gap-2 flex-wrap"><DashboardLink/><SyncButton scope="ACCOUNT" id={a.id}/><AccountDialog accountId={a.id}/></div>}/>
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">{[['Workspaces','WORKSPACE'],['Projects','PROJECT'],['Environments','ENVIRONMENT'],['Services','SERVICE']].map(([label,kind])=><Stat key={kind} label={label} value={resources.filter(r=>r.kind===kind).length}/>)}</div>
    <Tabs value={tab} onValueChange={setTab}><div className="border-border shrink-0 overflow-x-auto border-b"><TabsList className={tabListClass}>{['overview','workspaces','projects','services','databases','credentials','sync history','configuration'].map(t=><TabsTrigger key={t} value={t} className={tabClass+" capitalize"}><LabelIcon label={t}/>{t}</TabsTrigger>)}</TabsList></div>
      <TabsContent value="overview"><div className="rounded-md border bg-card"><DetailRow label="Account name">{a.name}</DetailRow><DetailRow label="Email">{a.email||'—'}</DetailRow><DetailRow label="Local account ID"><CopyText value={a.id}/></DetailRow><DetailRow label="Render user ID"><CopyText value={a.userId||'—'}/></DetailRow><DetailRow label="Sync status"><Status value={a.syncStatus}/></DetailRow><DetailRow label="Last synchronized">{date(a.syncedAt)}</DetailRow><DetailRow label="Created">{date(a.createdAt)}</DetailRow><DetailRow label="Connected workspace keys">{creds.length}</DetailRow></div></TabsContent>
      <TabsContent value="workspaces"><ResourceInventory resourceKinds={['WORKSPACE']} scope={scope} syncScope="ACCOUNT"/></TabsContent>
      <TabsContent value="projects"><ResourceInventory resourceKinds={['PROJECT']} scope={scope} syncScope="ACCOUNT"/></TabsContent>
      <TabsContent value="services"><ResourceInventory resourceKinds={['SERVICE','WORKFLOW']} scope={scope} syncScope="ACCOUNT"/></TabsContent>
      <TabsContent value="databases"><ResourceInventory resourceKinds={['POSTGRES','KEY_VALUE']} scope={scope} syncScope="ACCOUNT"/></TabsContent>
      <TabsContent value="credentials" className="space-y-4"><div className="flex gap-2 flex-wrap"><AccountDialog accountId={a.id}/><Button variant="outline" size="sm" disabled={busy} onClick={()=>void validate()}>{busy?<Loader2 className="animate-spin" size={15}/>:<CheckCircle2 size={15}/>} Validate credentials</Button></div>
      {credentialError?<Failure error={credentialError}/>:!creds.length?<Empty>No workspace keys saved.</Empty>:<div className="border rounded-lg overflow-auto"><table className="w-full text-sm"><thead className="text-left bg-muted/40"><tr>{['Label','Workspace ID','API key','Updated'].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>{creds.map(c=><tr key={c.ownerId} className="border-t"><td className="p-3">{c.label}</td><td className="p-3"><CopyText value={c.ownerId}/></td><td className="p-3 font-mono">••••••••••••</td><td className="p-3">{date(c.updatedAt)}</td></tr>)}</tbody></table></div>}
      {validation.map(v=><DetailRow key={v.ownerId} label={v.ownerId}><Status value={v.status}/> {v.message}</DetailRow>)}</TabsContent>
      <TabsContent value="sync history"><RunsTable runs={runs} targetId={a.id}/></TabsContent>
      <TabsContent value="configuration"><div className={panelClass+' space-y-4 max-w-xl'}><DetailRow label="Account name">{a.name}</DetailRow><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={()=>void update(!a.enabled)}>{a.enabled?'Disable':'Enable'} account</Button><Button variant="destructive" onClick={()=>setRemove(true)}><Trash2 size={15}/> Remove local account</Button></div></div></TabsContent>
    </Tabs>{remove&&<DeleteAccount account={a} close={()=>setRemove(false)}/>}</div>;
}
function DeleteAccount({account:a,close}:{account:RenderAccount;close:()=>void}){
  const [text,setText]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const navigate=useNavigate();const refresh=useRefreshRender();
  const remove=async()=>{setBusy(true);try{await renderRequest('/accounts/'+a.id,'DELETE',{confirmation:text});refresh();toast.success('Account disconnected');navigate('/render/accounts');}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <Dialog open onOpenChange={v=>{if(!v&&!busy)close();}}><DialogContent><DialogHeader><DialogTitle>Remove account</DialogTitle><DialogDescription>This removes local inventory and credentials only. Render-hosted services are not deleted.</DialogDescription></DialogHeader><Field label={'Type '+a.name+' to confirm'}><Input value={text} onChange={e=>setText(e.target.value)}/></Field>{error&&<p className="text-sm text-destructive">{error}</p>}<DialogFooter><Button variant="outline" onClick={close} disabled={busy}>Cancel</Button><Button variant="destructive" disabled={busy||text!==a.name} onClick={()=>void remove()}>{busy&&<Loader2 size={15} className="animate-spin"/>}Remove</Button></DialogFooter></DialogContent></Dialog>;
}
