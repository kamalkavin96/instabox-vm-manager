import { useState } from 'react';
import { useGetOracleInstancesByTenancyQuery } from '../instances/api/oracleInstanceApi';
import { Button } from '@/components/ui/button';
import { useRequest } from './useRequest';
import { volumePath, withQuery } from './api';
import SshAccess,{ WorkspaceError } from './SshAccess';
import { FileExplorer } from './OracleFiles';

type Mount={path:string;device:string;fileSystem:string;majorMinor:string};
function Mounts({tenancyId,resourceId,instanceId}:{tenancyId:string;resourceId:string;instanceId:string}){
  const base=volumePath(tenancyId,resourceId);
  const query=useRequest<Mount[]>(withQuery(base+'/mounts',{instanceId}));
  const [selected,setSelected]=useState('');
  const mount=query.data?.find(x=>x.path===selected)??query.data?.[0];
  return <div className="space-y-3">
    {query.error&&<WorkspaceError message={query.error} retry={query.refresh}/>}
    {query.loading&&<p className="text-sm text-muted-foreground">Verifying volume attachment and mounts…</p>}
    {query.data&&!query.data.length&&<p className="rounded border p-3 text-sm">Volume is attached but no supported mount was found. Mount the existing filesystem on the VM before browsing.</p>}
    {mount&&<><div className="flex flex-wrap items-center gap-2"><span className="text-xs text-muted-foreground">Verified mount</span><select className="rounded border bg-background px-2 py-1 text-sm" value={mount.path} onChange={e=>setSelected(e.target.value)}>{query.data?.map(x=><option key={x.path} value={x.path}>{x.path} · {x.fileSystem}</option>)}</select><span className="text-xs text-muted-foreground">{mount.device}</span><Button size="sm" variant="outline" onClick={query.refresh}>Refresh mounts</Button></div>
    <FileExplorer key={mount.path} base={base+'/files'} root={mount.path} extra={{instanceId,root:mount.path}} readOnly/></>}
  </div>;
}
export default function OracleVolumeFiles({tenancyId,resourceId,region}:{tenancyId:string;resourceId:string;region:string}){
  const query=useGetOracleInstancesByTenancyQuery(tenancyId);
  const [id,setId]=useState('');
  const options=(query.currentData??[]).filter(x=>x.region===region&&x.lifecycleState==='RUNNING');
  return <div className="space-y-3"><div className="rounded border p-3 text-sm"><p className="font-medium">Browse an attached volume</p><p className="mt-1 text-xs text-muted-foreground">Select its attached VM. The server verifies the live attachment and matching Linux device before exposing a read-only file browser. No mounting or formatting is performed.</p><select aria-label="Attached compute instance" className="mt-2 w-full rounded border bg-background p-2 text-sm" value={id} onChange={e=>setId(e.target.value)}><option value="">Choose compute instance</option>{options.map(x=><option key={x.instanceId} value={x.instanceId}>{x.displayName} · {x.privateIp??x.publicIp??'No address'}</option>)}</select></div>
    {query.isError&&<WorkspaceError message="Unable to load compute instances" retry={()=>void query.refetch()}/>}
    {id&&<SshAccess key={id} tenancyId={tenancyId} instanceId={id}><Mounts tenancyId={tenancyId} resourceId={resourceId} instanceId={id}/></SshAccess>}
  </div>;
}
