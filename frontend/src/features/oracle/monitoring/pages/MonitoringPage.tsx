import { Link } from 'react-router-dom';
import { Activity, Server, Database, HardDrive, DatabaseZap, RefreshCw, ExternalLink } from 'lucide-react';
import { useGetOracleInstancesQuery } from '../../instances/api/oracleInstanceApi';
import { useGetOracleHeatWaveSystemsQuery } from '../../heatwave/api/oracleHeatWaveApi';
import { useGetOracleStorageQuery } from '../../storage/api/oracleStorageApi';
import { useGetOracleBucketsQuery } from '../../object-storage/api/oracleObjectStorageApi';
import { Button } from '@/components/ui/button';
import AppPageHeader from '@/components/common/AppPageHeader';

type Row={name:string;state:string;region:string;href:string};
export default function MonitoringPage(){
  const vm=useGetOracleInstancesQuery();
  const db=useGetOracleHeatWaveSystemsQuery();
  const storage=useGetOracleStorageQuery();
  const buckets=useGetOracleBucketsQuery();
  const route=(type:string,tenancy:string,id:string)=>'/oracle/'+type+'/'+encodeURIComponent(tenancy)+'/'+encodeURIComponent(id);
  const groups=[
    {title:'Compute',Icon:Server,query:vm,rows:(vm.currentData??[]).filter(x=>x.lifecycleState!=='TERMINATED').map(x=>({name:x.displayName,state:x.lifecycleState,region:x.region,href:route('instances',x.tenancyId,x.instanceId)}))},
    {title:'MySQL HeatWave',Icon:Database,query:db,rows:(db.currentData??[]).filter(x=>x.lifecycleState!=='DELETED').map(x=>({name:x.displayName,state:x.lifecycleState,region:x.region,href:route('heatwave',x.tenancyId,x.dbSystemId)}))},
    {title:'Volumes',Icon:HardDrive,query:storage,rows:(storage.currentData??[]).filter(x=>['BLOCK_VOLUME','BOOT_VOLUME'].includes(x.resourceType)).map(x=>({name:x.displayName,state:x.lifecycleState??'Unknown',region:x.region,href:route('storage',x.tenancyId,x.resourceId)}))},
    {title:'Object storage',Icon:DatabaseZap,query:buckets,rows:(buckets.currentData??[]).map(x=>({name:x.bucketName,state:x.storageTier,region:x.region,href:'/oracle/object-storage/'+x.id}))},
  ];
  const monitoringUrl=import.meta.env.VITE_ORACLE_MONITORING_URL;
  return <div className="space-y-3"><AppPageHeader title="Oracle monitoring" subtitle="Synchronized resource inventory and lifecycle status" actions={<div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>groups.forEach(g=>void g.query.refetch())}><RefreshCw className="size-4"/>Refresh</Button>{monitoringUrl&&/^https?:\/\//.test(monitoringUrl)&&<Button size="sm" asChild variant="outline"><a href={monitoringUrl} target="_blank" rel="noreferrer"><ExternalLink className="size-4"/>External monitoring</a></Button>}</div>}/>
    <div className="flex items-center gap-2 rounded border p-3 text-xs text-muted-foreground"><Activity className="size-4"/>Lifecycle state is inventory data, not uptime or service health. Open a compute instance and select Metrics for a live guest snapshot.</div>
    <div className="grid items-start gap-3 lg:grid-cols-2">{groups.map(({title,Icon,query,rows})=><section className="rounded-lg border" key={title}><header className="flex items-center gap-2 border-b px-3 py-2"><Icon className="size-4 text-muted-foreground"/><h3 className="mr-auto text-sm font-medium">{title}</h3><span className="text-xs">{query.isFetching?'Loading…':query.isError?'Unavailable':rows.length}</span></header>{query.isError?<div className="p-3 text-xs text-destructive">Inventory unavailable <Button variant="ghost" size="sm" onClick={()=>void query.refetch()}>Retry</Button></div>:rows.length? <ul className="divide-y">{rows.map((row:Row)=><li key={row.href}><Link to={row.href} className="flex items-center gap-2 px-3 py-2 hover:bg-muted/40"><div className="min-w-0 flex-1"><p className="truncate text-sm">{row.name}</p><p className="text-xs text-muted-foreground">{row.region}</p></div><span className={'rounded border px-2 py-0.5 text-xs '+(['RUNNING','ACTIVE','AVAILABLE'].includes(row.state)?'text-emerald-600':'text-muted-foreground')}>{row.state}</span></Link></li>)}</ul>:<p className="p-3 text-xs text-muted-foreground">No resources</p>}</section>)}</div>
  </div>;
}
