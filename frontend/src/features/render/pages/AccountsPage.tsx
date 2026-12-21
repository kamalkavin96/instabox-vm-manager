import { useState } from 'react';
import { Link } from 'react-router-dom';
import AppPageHeader from '@/components/common/AppPageHeader';
import { KeyRound, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGetRenderAccountsQuery,useGetRenderOptionsQuery } from '../common/api';
import { date } from '../common/types';
import { Failure,Loading,Empty,DashboardLink,Status,Stat,SyncButton,LabelIcon } from '../components/shared';
import AccountDialog from '../components/AccountDialog';
export default function AccountsPage(){
  const {data:accounts=[],isLoading,error,refetch}=useGetRenderAccountsQuery();
  const {data:options=[]}=useGetRenderOptionsQuery();
  const [search,setSearch]=useState('');
  const filtered=accounts.filter(a=>(a.name+' '+(a.email||'')).toLowerCase().includes(search.toLowerCase()));
  return <div className="space-y-4"><AppPageHeader title="Render accounts" breadcrumb="Render / Accounts" icon={<KeyRound/>} actions={<div className="flex flex-wrap gap-2"><DashboardLink/><SyncButton/><AccountDialog/></div>}/>
  {isLoading?<Loading/>:error?<Failure error={error} retry={()=>void refetch()}/>:<>
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3"><Stat label="Accounts" value={accounts.length}/><Stat label="Enabled" value={accounts.filter(a=>a.enabled).length}/><Stat label="Workspaces" value={options.filter(o=>o.kind==='WORKSPACE').length}/><Stat label="Compute / databases" value={options.filter(o=>['SERVICE','POSTGRES','KEY_VALUE','WORKFLOW'].includes(o.kind)).length}/></div>
    <Input placeholder="Search accounts" aria-label="Search accounts" value={search} onChange={e=>setSearch(e.target.value)} className="max-w-sm"/>
    {!filtered.length?<Empty>No accounts found. Add a Render account to begin.</Empty>:<div className="overflow-auto border rounded-md"><table className="w-full text-sm text-left"><thead className="bg-muted/50 text-muted-foreground"><tr>{['Account','Workspaces','Projects','Services','Databases','Status','Last sync','Actions'].map(t=><th key={t} className="px-3 py-2 font-medium whitespace-nowrap"><span className="flex items-center gap-1.5"><LabelIcon label={t} size={14}/>{t}</span></th>)}</tr></thead><tbody>{filtered.map(a=>{const rows=options.filter(o=>o.accountId===a.id);return <tr key={a.id} className="border-t hover:bg-muted/20"><td className="px-3 py-2"><div className="flex items-center gap-2"><span className="bg-violet-500/10 text-violet-500 p-2 rounded-md"><KeyRound size={17}/></span><div><Link className="font-semibold hover:underline" to={'/render/accounts/'+a.id}>{a.name}</Link><p className="text-xs text-muted-foreground">{a.email||a.userId}</p></div></div></td>{[['WORKSPACE'],['PROJECT'],['SERVICE','WORKFLOW'],['POSTGRES','KEY_VALUE']].map(ks=><td key={ks.join()} className="px-3 py-2 tabular-nums">{rows.filter(o=>ks.includes(o.kind)).length}</td>)}<td className="px-3 py-2"><Status value={a.enabled?a.syncStatus:'DISABLED'}/></td><td className="px-3 py-2 text-xs whitespace-nowrap">{date(a.syncedAt)}</td><td className="px-3 py-2"><div className="flex items-center gap-1"><SyncButton scope="ACCOUNT" id={a.id} label="Sync"/><Button size="sm" variant="ghost" asChild><Link to={'/render/accounts/'+a.id}>Manage <ArrowRight size={14}/></Link></Button></div></td></tr>;})}</tbody></table></div>}
  </>}</div>;
}
