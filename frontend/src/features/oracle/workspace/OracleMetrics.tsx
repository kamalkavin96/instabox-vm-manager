import { Button } from '@/components/ui/button';
import { vmPath } from './api';
import { useRequest } from './useRequest';
import SshAccess,{ WorkspaceError } from './SshAccess';

type Snapshot={uptime:string;memory:string;disks:string};
function Metrics({tenancyId,instanceId}:{tenancyId:string;instanceId:string}){
  const data=useRequest<Snapshot>(vmPath(tenancyId,instanceId)+'/metrics');
  const lines=(data.data?.memory??'').split('\n');
  const memory=lines.find(line=>line.startsWith('Mem:'))?.trim().split(/\s+/);
  const total=Number(memory?.[1]??0),available=Number(memory?.[6]??0);
  const used=total>0?Math.max(0,Math.min(100,100*(total-available)/total)):null;
  return <div className="space-y-3"><div className="flex items-center justify-between"><h3 className="text-sm font-medium">Live guest metrics snapshot</h3><Button size="sm" variant="outline" disabled={data.loading} onClick={data.refresh}>Refresh</Button></div>
    {data.error&&<WorkspaceError message={data.error} retry={data.refresh}/>}
    {data.loading&&<p className="text-sm text-muted-foreground">Collecting metrics over SSH…</p>}
    {data.data&&<><div className="grid gap-3 md:grid-cols-2"><div className="rounded border p-3"><p className="text-xs text-muted-foreground">Uptime / load average</p><p className="mt-1 text-sm">{data.data.uptime}</p></div><div className="rounded border p-3"><p className="text-xs text-muted-foreground">Memory used (total minus available)</p><p className="mt-1 text-lg font-medium">{used===null?'Unavailable':used.toFixed(1)+'%'}</p>{used!==null&&<progress className="h-2 w-full" max={100} value={used}/>}</div></div><div className="rounded border p-3"><h4 className="mb-2 text-sm font-medium">Mounted filesystem capacity (bytes)</h4><pre className="overflow-auto text-xs">{data.data.disks}</pre></div></>}
  </div>;
}
export default function OracleMetrics(props:{tenancyId:string;instanceId:string}){return <SshAccess {...props}><Metrics {...props}/></SshAccess>;}
