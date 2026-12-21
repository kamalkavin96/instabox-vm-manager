import { useEffect,useState } from 'react';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGetRenderSyncRunsQuery,renderRequest,errorMessage } from '../common/api';
import { RunsTable,Failure,Loading,Status,SyncButton,Stat } from '../components/shared';
import { date } from '../common/types';
interface ActivityRow {id:string;action:string;resourceId:string;ownerId:string;status:string;createdAt:string}
export default function ActivityPage(){
  const {data:runs=[],isLoading,error,refetch}=useGetRenderSyncRunsQuery(undefined,{pollingInterval:2500});
  const [activity,setActivity]=useState<ActivityRow[]>([]);const [failure,setFailure]=useState<string>('');
  useEffect(()=>{const c=new AbortController();void renderRequest<ActivityRow[]>('/activity','GET',undefined,c.signal).then(setActivity).catch(e=>{if(!c.signal.aborted)setFailure(errorMessage(e));});return ()=>c.abort();},[]);
  const refresh=()=>{void refetch();void renderRequest<ActivityRow[]>('/activity').then(setActivity).catch(e=>setFailure(errorMessage(e)));};
  return <div className="space-y-4"><AppPageHeader title="Sync activity" breadcrumb="Render / Activity" icon={<Activity/>} actions={<div className="flex gap-2"><SyncButton/><Button size="sm" variant="outline" onClick={refresh}>Refresh</Button></div>}/><div className="grid grid-cols-2 xl:grid-cols-4 gap-3"><Stat label="Recent runs" value={runs.length}/><Stat label="Successful" value={runs.filter(r=>r.status==='SUCCESS').length}/><Stat label="Partial / failed" value={runs.filter(r=>['PARTIAL','FAILED'].includes(r.status)).length}/><Stat label="In progress" value={runs.filter(r=>['QUEUED','RUNNING'].includes(r.status)).length}/></div>
    {isLoading?<Loading/>:error?<Failure error={error} retry={()=>void refetch()}/>:<RunsTable runs={runs}/>}
    <h2 className="text-lg font-semibold">Resource operations</h2>{failure&&<p className="text-destructive text-sm">{failure}</p>}<div className="overflow-auto border rounded-lg"><table className="w-full text-sm"><thead className="text-left bg-muted/50"><tr>{['Operation','Resource ID','Workspace','Status','Time'].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>{activity.map(a=><tr key={a.id} className="border-t"><td className="p-3">{a.action}</td><td className="p-3 text-xs font-mono">{a.resourceId}</td><td className="p-3 text-xs font-mono">{a.ownerId}</td><td className="p-3"><Status value={a.status}/></td><td className="p-3 whitespace-nowrap">{date(a.createdAt)}</td></tr>)}</tbody></table></div></div>;
}
