import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Server, Database, HardDrive, FolderTree, DatabaseZap, RefreshCw, ChevronRight, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGetOracleCompartmentsByTenancyQuery } from '../../compartments/api/oracleCompartmentApi';
import { useGetOracleInstancesByTenancyQuery } from '../../instances/api/oracleInstanceApi';
import { useGetOracleHeatWaveByTenancyQuery } from '../../heatwave/api/oracleHeatWaveApi';
import { useGetOracleStorageByTenancyQuery } from '../../storage/api/oracleStorageApi';
import { useGetOracleBucketsByTenancyQuery } from '../../object-storage/api/oracleObjectStorageApi';

type Row = { id: string; name: string; detail?: string | null; state?: string | null; href: string };
type Group = { title: string; icon: LucideIcon; rows: Row[]; loading: boolean; error: boolean; retry: () => void };
const segment = encodeURIComponent;

function ResourceGroup({ title, icon: Icon, rows, loading, error, retry }: Group) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? rows : rows.slice(0, 8);
  return <section className="min-w-0 rounded-lg border bg-card oracle-resource-group">
    <header className="flex items-center gap-2 border-b px-3 py-2">
      <Icon className="size-4 text-sky-500" />
      <h3 className="flex-1 text-sm font-medium">{title}</h3>
      <span className="rounded bg-sky-500/10 px-2 py-0.5 text-xs font-semibold text-sky-600">{error ? '—' : loading ? '…' : rows.length}</span>
      <Button size="icon" variant="ghost" className="size-7" disabled={loading} onClick={retry} aria-label={`Refresh ${title}`}><RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} /></Button>
    </header>
    {error && <p role="alert" className="px-3 py-2 text-xs text-destructive">Unable to refresh resources. Retry using the refresh button.</p>}
    {loading && !rows.length && <p className="p-3 text-xs text-muted-foreground">Loading resources…</p>}
    {!loading && !error && !rows.length && <p className="p-3 text-xs text-muted-foreground">No matching resources.</p>}
    <ul className="divide-y">{visible.map(row => <li key={row.id}><Link to={row.href} className="flex min-w-0 items-center gap-2 px-3 py-2 hover:bg-muted/50 focus-visible:outline focus-visible:outline-2">
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium" title={row.name}>{row.name}</p>{row.detail && <p className="truncate text-xs text-muted-foreground">{row.detail}</p>}</div>
      {row.state && <span className="max-w-28 truncate rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground" title={row.state}>{row.state}</span>}
      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
    </Link></li>)}</ul>
    {rows.length > 8 && <Button variant="ghost" size="sm" className="w-full rounded-t-none border-t text-xs" onClick={() => setExpanded(v => !v)}>{expanded ? 'Show less' : `Show all ${rows.length}`}</Button>}
  </section>;
}

export default function OracleResourceGrid({ tenancyId, compartmentId }: { tenancyId: string; compartmentId?: string }) {
  const [search, setSearch] = useState('');
  const options = { skip: !tenancyId };
  const c = useGetOracleCompartmentsByTenancyQuery(tenancyId, options);
  const i = useGetOracleInstancesByTenancyQuery(tenancyId, options);
  const h = useGetOracleHeatWaveByTenancyQuery(tenancyId, options);
  const s = useGetOracleStorageByTenancyQuery({ tenancyId }, options);
  const b = useGetOracleBucketsByTenancyQuery(tenancyId, options);
  const scope = <T extends { compartmentId: string | null },>(rows: T[]) => rows.filter(row => !compartmentId || row.compartmentId === compartmentId);
  const path = (kind: string, id: string) => `/oracle/${kind}/${segment(tenancyId)}/${segment(id)}`;
  const groups: Group[] = [
    { title: 'Compartments', icon: FolderTree, rows: (c.currentData ?? []).filter(x => !x.rootCompartment && x.lifecycleState !== 'DELETED' && (!compartmentId || x.parentCompartmentId === compartmentId)).map(x => ({id:x.compartmentId,name:x.name,state:x.lifecycleState,href:path('compartments',x.compartmentId)})), loading:c.isFetching,error:c.isError,retry:()=>{void c.refetch();} },
    { title: 'Compute Instances', icon: Server, rows: scope(i.currentData ?? []).filter(x=>x.lifecycleState !== 'TERMINATED').map(x=>({id:x.instanceId,name:x.displayName,detail:x.region,state:x.lifecycleState,href:path('instances',x.instanceId)})), loading:i.isFetching,error:i.isError,retry:()=>{void i.refetch();} },
    { title: 'MySQL HeatWave', icon: Database, rows: scope(h.currentData ?? []).filter(x=>x.lifecycleState !== 'DELETED').map(x=>({id:x.dbSystemId,name:x.displayName,detail:x.region,state:x.lifecycleState,href:path('heatwave',x.dbSystemId)})), loading:h.isFetching,error:h.isError,retry:()=>{void h.refetch();} },
    { title: 'Volumes', icon: HardDrive, rows: scope(s.currentData ?? []).filter(x=>['BOOT_VOLUME','BLOCK_VOLUME'].includes(x.resourceType) && x.lifecycleState !== 'TERMINATED').map(x=>({id:x.resourceId,name:x.displayName,detail:x.region,state:x.lifecycleState,href:path('storage',x.resourceId)})), loading:s.isFetching,error:s.isError,retry:()=>{void s.refetch();} },
    { title: 'Object Storage', icon: DatabaseZap, rows: scope(b.currentData ?? []).map(x=>({id:String(x.id),name:x.bucketName,detail:x.region,state:x.storageTier,href:`/oracle/object-storage/${x.id}`})), loading:b.isFetching,error:b.isError,retry:()=>{void b.refetch();} },
  ];
  const term = search.trim().toLowerCase();
  return <div className="space-y-3"><div className="flex flex-wrap items-center gap-2"><Input className="h-8 max-w-xs" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Filter resources…" aria-label="Filter resources" /><span className="text-xs text-muted-foreground">Synced inventory · {compartmentId ? 'Direct compartment scope' : 'All tenancy regions'}</span></div><div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">{groups.map(group=><ResourceGroup key={group.title} {...group} rows={group.rows.filter(row=>`${row.name} ${row.detail ?? ''} ${row.state ?? ''}`.toLowerCase().includes(term))} />)}</div></div>;
}
