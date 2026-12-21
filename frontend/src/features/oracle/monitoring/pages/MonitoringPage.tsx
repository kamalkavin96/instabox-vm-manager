import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Server, Database, HardDrive, DatabaseZap, RefreshCw, ExternalLink, Cpu, MemoryStick, Globe2, CheckCircle2 } from 'lucide-react';
import { useGetOracleInstancesQuery } from '../../instances/api/oracleInstanceApi';
import { useGetOracleHeatWaveSystemsQuery } from '../../heatwave/api/oracleHeatWaveApi';
import { useGetOracleStorageQuery } from '../../storage/api/oracleStorageApi';
import { useGetOracleBucketsQuery } from '../../object-storage/api/oracleObjectStorageApi';
import { useGetOracleTenanciesQuery } from '../../tenancies/api/oracleTenancyApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Bars, Panel, Stat, Status, Warning } from '../../shared/components/OracleDashboard';
import { CloudMetric } from '../../workspace/OracleMetrics';

type Row={name:string;state:string;region:string;href:string;tenancyId:string;type:string};
const ready=new Set(['RUNNING','ACTIVE','AVAILABLE']);
function countBy(rows:Row[],key:(r:Row)=>string){const group=new Map<string,number>();for(const r of rows)group.set(key(r),(group.get(key(r))??0)+1);return [...group].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value);}
export default function MonitoringPage(){
  const vm=useGetOracleInstancesQuery();
  const db=useGetOracleHeatWaveSystemsQuery();
  const storage=useGetOracleStorageQuery();
  const buckets=useGetOracleBucketsQuery();
  const tenants=useGetOracleTenanciesQuery();
  const [tenancy,setTenancy]=useState('');
  const [region,setRegion]=useState('');
  const [search,setSearch]=useState('');
  const [activeId,setActiveId]=useState('');
  const [stateFilter,setStateFilter]=useState('all');
  const route=(type:string,tenancy:string,id:string)=>'/oracle/'+type+'/'+encodeURIComponent(tenancy)+'/'+encodeURIComponent(id);
  const groups=[
    {title:'Compute',Icon:Server,query:vm,rows:(vm.currentData??[]).filter(x=>!['TERMINATED','TERMINATING'].includes(x.lifecycleState)).map(x=>({type:'Compute',tenancyId:x.tenancyId,name:x.displayName,state:x.lifecycleState,region:x.region,href:route('instances',x.tenancyId,x.instanceId)}))},
    {title:'MySQL HeatWave',Icon:Database,query:db,rows:(db.currentData??[]).filter(x=>x.lifecycleState!=='DELETED').map(x=>({type:'MySQL',tenancyId:x.tenancyId,name:x.displayName,state:x.lifecycleState,region:x.region,href:route('heatwave',x.tenancyId,x.dbSystemId)}))},
    {title:'Volumes',Icon:HardDrive,query:storage,rows:(storage.currentData??[]).filter(x=>['BLOCK_VOLUME','BOOT_VOLUME'].includes(x.resourceType)&&x.lifecycleState!=='TERMINATED').map(x=>({type:'Volume',tenancyId:x.tenancyId,name:x.displayName,state:x.lifecycleState??'Unknown',region:x.region,href:route('storage',x.tenancyId,x.resourceId)}))},
    {title:'Object storage',Icon:DatabaseZap,query:buckets,rows:(buckets.currentData??[]).map(x=>({type:'Bucket',tenancyId:x.tenancyId,name:x.bucketName,state:x.storageTier,region:x.region,href:'/oracle/object-storage/'+x.id}))},
  ];
  const scope=(x:{tenancyId:string;region:string})=>(!tenancy||x.tenancyId===tenancy)&&(!region||x.region===region);
  const all=groups.flatMap(g=>g.rows).filter(scope);
  const regions=[...new Set(groups.flatMap(g=>g.rows).filter(x=>!tenancy||x.tenancyId===tenancy).map(x=>x.region))].sort();
  const compute=(vm.currentData??[]).filter(x=>scope(x)&&!['TERMINATED','TERMINATING'].includes(x.lifecycleState));
  const volume=(storage.currentData??[]).filter(x=>scope(x)&&['BLOCK_VOLUME','BOOT_VOLUME'].includes(x.resourceType)&&x.lifecycleState!=='TERMINATED');
  const errors=groups.filter(g=>g.query.isError);
  const loading=groups.some(g=>g.query.isLoading);
  const active=compute.find(x=>x.instanceId===activeId)??compute.find(x=>x.lifecycleState==='RUNNING')??compute[0];
  const distribution=countBy(all.filter(x=>x.type!=='Bucket'),x=>x.state);
  const monitorUrl=import.meta.env.VITE_ORACLE_MONITORING_URL;
  return <div className="oracle-density space-y-3"><AppPageHeader title="Oracle monitoring" subtitle="Fleet status, provisioned capacity and instance telemetry" actions={<div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>groups.forEach(g=>void g.query.refetch())}><RefreshCw className="size-4"/>Refresh inventory</Button>{monitorUrl&&/^https?:\/\//.test(monitorUrl)&&<Button size="sm" asChild variant="outline"><a href={monitorUrl} target="_blank" rel="noreferrer"><ExternalLink className="size-4"/>External monitoring</a></Button>}</div>}/>
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2"><select className="oracle-select max-w-56" aria-label="Tenancy" value={tenancy} onChange={e=>{setTenancy(e.target.value);setRegion('');setActiveId('');}}><option value="">All tenancies</option>{tenants.currentData?.map(t=><option key={t.tenancyId} value={t.tenancyId}>{t.accountName}</option>)}</select><select className="oracle-select max-w-48" aria-label="Region" value={region} onChange={e=>{setRegion(e.target.value);setActiveId('');}}><option value="">All regions</option>{regions.map(r=><option key={r}>{r}</option>)}</select><Input className="max-w-xs" placeholder="Search inventory" value={search} onChange={e=>setSearch(e.target.value)}/><select className="oracle-select max-w-44" aria-label="Lifecycle filter" value={stateFilter} onChange={e=>setStateFilter(e.target.value)}><option value="all">All states</option><option value="ready">Active / available</option><option value="other">Other states</option></select></div>
    {errors.length>0&&<Warning>Partial inventory: {errors.map(g=>g.title).join(', ')} unavailable. Counts can be incomplete.</Warning>}
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4"><Stat icon={Server} label="Compute instances" value={vm.isError?'—':vm.isLoading?'…':compute.length} detail={vm.isError?'Unavailable':compute.filter(x=>x.lifecycleState==='RUNNING').length+' running'}/><Stat icon={Cpu} tone="violet" label="Provisioned OCPUs" value={vm.isError||vm.isLoading||compute.some(x=>x.ocpus==null)?'—':compute.reduce((a,b)=>a+(b.ocpus??0),0)} detail="Allocated, not utilization"/><Stat icon={MemoryStick} tone="green" label="Provisioned RAM" value={vm.isError||vm.isLoading||compute.some(x=>x.memoryInGBs==null)?'—':compute.reduce((a,b)=>a+(b.memoryInGBs??0),0)+' GB'}/><Stat icon={HardDrive} tone="amber" label="Volume capacity" value={storage.isError||storage.isLoading||volume.some(x=>x.sizeInGBs==null)?'—':volume.reduce((a,b)=>a+(b.sizeInGBs??0),0)+' GB'}/></div>
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4"><Stat icon={Database} tone="violet" label="MySQL systems" value={db.isError||db.isLoading?'—':groups[1].rows.filter(scope).length}/><Stat icon={DatabaseZap} tone="sky" label="Object buckets" value={buckets.isError||buckets.isLoading?'—':groups[3].rows.filter(scope).length}/><Stat icon={Globe2} tone="amber" label="Regions represented" value={loading?'…':new Set(all.map(x=>x.region)).size}/><Stat icon={CheckCircle2} tone="green" label="Ready lifecycle states" value={loading?'…':all.filter(x=>ready.has(x.state)&&x.type!=='Bucket').length} detail="Not an uptime check"/></div>
    <div className="grid gap-3 lg:grid-cols-3"><Panel title="Resource distribution"><Bars rows={countBy(all,x=>x.type)}/></Panel><Panel title="Lifecycle state distribution"><Bars rows={distribution}/></Panel><Panel title="Resources by region"><Bars rows={countBy(all,x=>x.region).slice(0,12)}/></Panel></div>
    <Panel title="Instance telemetry" action={active&&<Button variant="outline" size="sm" asChild><Link to={route('instances',active.tenancyId,active.instanceId)}>Open instance</Link></Button>}><select aria-label="Instance to monitor" className="oracle-select max-w-md" value={active?.instanceId??''} onChange={e=>setActiveId(e.target.value)}><option value="">Choose instance</option>{compute.map(x=><option key={x.instanceId} value={x.instanceId}>{x.displayName} · {x.region}</option>)}</select>{active?<CloudMetric key={active.instanceId} tenancyId={active.tenancyId} instanceId={active.instanceId}/>:<Status empty/>}</Panel>
    <p className="text-xs text-muted-foreground">Inventory states are synchronized data, not real-time uptime or health checks. OCI metric charts show actual returned agent telemetry.</p>
    <div className="grid items-start gap-3 lg:grid-cols-2">{groups.map(({title,Icon,query,rows})=>{const filtered=rows.filter(scope).filter(x=>[x.name,x.region,x.state].join(' ').toLowerCase().includes(search.toLowerCase())&&(stateFilter==='all'||(stateFilter==='ready'?ready.has(x.state):!ready.has(x.state))));return <section className="rounded-lg border bg-card" key={title}><header className="flex items-center gap-2 border-b px-3 py-2"><Icon className="size-4 text-sky-500"/><h3 className="mr-auto text-sm font-medium">{title}</h3><span className="text-xs">{query.isFetching?'Loading…':query.isError?'Unavailable':filtered.length}</span></header>{query.isError?<Status error="Inventory unavailable" refresh={()=>void query.refetch()}/>:filtered.length?<ul className="max-h-80 overflow-auto divide-y">{filtered.map((row:Row)=><li key={row.href}><Link to={row.href} className="flex items-center gap-2 px-3 py-2 hover:bg-muted/40"><div className="min-w-0 flex-1"><p className="truncate text-sm">{row.name}</p><p className="text-xs text-muted-foreground">{row.region}</p></div><span className={'rounded border px-2 py-0.5 text-xs '+(ready.has(row.state)?'text-emerald-600':'text-muted-foreground')}>{row.state}</span></Link></li>)}</ul>:<Status empty/>}</section>})}</div>
  </div>;
}
