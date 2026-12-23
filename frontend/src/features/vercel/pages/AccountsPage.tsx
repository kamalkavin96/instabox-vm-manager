import {useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,KeyRound,Search} from 'lucide-react';
import AppPageHeader from '@/components/common/AppPageHeader';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {useGetVercelAccountsQuery,useGetVercelSummaryQuery} from '../api/vercelApi';
import {date,type Account} from '../api/types';
import {CredentialButton} from '../components/Dialogs';
import {Dashboard,Empty,ErrorPanel,Loading,Status,SummaryCards,SyncButton} from '../components/shared';
function AccountRow({account:a}:{account:Account}){
  const {data:s}=useGetVercelSummaryQuery({accountId:a.id});
  return <tr className="border-t hover:bg-muted/20"><td className="px-3 py-2"><div className="flex items-center gap-2"><span className="rounded-md bg-violet-500/10 p-2 text-violet-500"><KeyRound className="size-4"/></span><div><Link className="font-semibold hover:underline" to={'/vercel/accounts/'+a.id}>{a.name}</Link><p className="text-xs text-muted-foreground">{a.email||a.username||a.remoteUserId}</p></div></div></td>{[s?.teams,s?.projects,s?.deployments,s?.domains].map((v,i)=><td key={i} className="px-3 py-2 tabular-nums">{v??'—'}</td>)}<td className="px-3 py-2"><Status value={a.syncStatus}/></td><td className="whitespace-nowrap px-3 py-2 text-xs">{date(a.syncedAt)}</td><td className="px-3 py-2"><div className="flex gap-1"><SyncButton targetId={a.id} path={'/accounts/'+a.id+'/sync'}/><Button variant="ghost" size="sm" asChild><Link to={'/vercel/accounts/'+a.id}>Manage <ArrowRight className="size-4"/></Link></Button></div></td></tr>;
}
export default function AccountsPage(){
  const {data:accounts=[],isLoading,error,refetch}=useGetVercelAccountsQuery();
  const [search,setSearch]=useState('');
  const filtered=accounts.filter(a=>[a.name,a.email,a.username].join(' ').toLowerCase().includes(search.toLowerCase()));
  return <div className="space-y-4"><AppPageHeader title="Vercel accounts" subtitle={accounts.length+' connected accounts'} breadcrumb="Vercel / Accounts" icon={<KeyRound/>} actions={<><Dashboard/><SyncButton label="Sync all"/><CredentialButton/></>}/><SummaryCards/>
    <div className="relative max-w-sm"><Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground"/><Input className="pl-8" aria-label="Search accounts" placeholder="Search accounts" value={search} onChange={e=>setSearch(e.target.value)}/></div>
    {isLoading?<Loading/>:error?<ErrorPanel error={error} retry={()=>void refetch()}/>:!filtered.length?<Empty>No accounts found. Connect a Vercel account to begin.</Empty>:<div className="overflow-auto rounded-md border"><table className="w-full text-left text-sm"><thead className="bg-muted text-xs text-muted-foreground"><tr>{['Account','Teams','Projects','Deployments','Domains','Status','Last sync','Actions'].map(s=><th className="whitespace-nowrap px-3 py-2" key={s}>{s}</th>)}</tr></thead><tbody>{filtered.map(a=><AccountRow key={a.id} account={a}/>)}</tbody></table></div>}</div>;
}
