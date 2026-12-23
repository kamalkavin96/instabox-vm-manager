import {useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {KeyRound,Info,Activity,Settings,Trash2} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs';
import AppPageHeader from '@/components/common/AppPageHeader';
import {useGetVercelAccountQuery} from '../api/vercelApi';
import {date,kinds,labels,type Account} from '../api/types';
import {ConfirmDialog,CredentialButton} from '../components/Dialogs';
import InventoryTable from '../components/InventoryTable';
import {CopyValue,Dashboard,ErrorPanel,icons,Loading,Row,SummaryCards,SyncButton,SyncHistory,SyncMeta,tabList,tabTrigger} from '../components/shared';
export default function AccountDetailsPage(){
  const {id=''}=useParams();const {currentData:a,isLoading,error,refetch}=useGetVercelAccountQuery(id,{skip:!id});
  return isLoading?<Loading/>:error||!a?<ErrorPanel error={error||new Error('Account not found')} retry={()=>void refetch()}/>:<AccountContent key={id} account={a}/>;
}
function AccountContent({account:a}:{account:Account}){
  const navigate=useNavigate();const [remove,setRemove]=useState(false);
  return <div className="space-y-4"><AppPageHeader title={a.name} subtitle={a.email||a.username||a.remoteUserId} breadcrumb={<><Link to="/vercel/accounts" className="hover:underline">Vercel / Accounts</Link> / {a.name}</>} icon={<KeyRound/>} metadata={<SyncMeta time={a.syncedAt} state={a.syncStatus}/>} actions={<><Dashboard/><SyncButton targetId={a.id} path={'/accounts/'+a.id+'/sync'}/><CredentialButton account={a}/></>}/>
    <SummaryCards accountId={a.id}/>
    <Tabs defaultValue="overview"><TabsList className={tabList}><TabsTrigger className={tabTrigger} value="overview"><Info/> Overview</TabsTrigger>{kinds.map(k=>{const Icon=icons[k];return <TabsTrigger key={k} className={tabTrigger} value={k}><Icon/>{labels[k]}</TabsTrigger>;})}<TabsTrigger className={tabTrigger} value="activity"><Activity/> Sync history</TabsTrigger><TabsTrigger className={tabTrigger} value="settings"><Settings/> Credentials</TabsTrigger></TabsList>
    <TabsContent value="overview"><div className="rounded-md border bg-card"><Row label="Account name">{a.name}</Row><Row label="Email">{a.email||'—'}</Row><Row label="Username">{a.username||'—'}</Row><Row label="Vercel user ID"><CopyValue value={a.remoteUserId}/></Row><Row label="Default team"><CopyValue value={a.defaultTeamId}/></Row><Row label="Local account ID"><CopyValue value={a.id}/></Row><Row label="Connected at">{date(a.createdAt)}</Row><Row label="Last successful sync">{date(a.syncedAt)}</Row>{a.syncMessage&&<Row label="Sync note">{a.syncMessage}</Row>}</div></TabsContent>
    {kinds.map(kind=><TabsContent key={kind} value={kind}><InventoryTable kind={kind} accountId={a.id} parentId={kind==='TEAM'?a.id:undefined}/></TabsContent>)}
    <TabsContent value="activity"><SyncHistory id={a.id}/></TabsContent>
    <TabsContent value="settings"><div className="space-y-3 rounded-md border p-4"><Row label="Access token">•••••••••••••• (encrypted at rest)</Row><div className="flex flex-wrap gap-2"><CredentialButton account={a}/><Button size="sm" variant="destructive" onClick={()=>setRemove(true)}><Trash2 className="size-4"/> Disconnect account</Button></div><p className="text-sm text-muted-foreground">Disconnecting deletes local inventory and the saved token, not Vercel-hosted resources.</p></div></TabsContent></Tabs>
    {remove&&<ConfirmDialog name={a.name} title="Disconnect account" description="Removes the local account, token, and all local descendants. No remote Vercel resources are deleted." path={'/accounts/'+a.id} close={()=>setRemove(false)} onSuccess={()=>navigate('/vercel/accounts')}/>}</div>;
}
