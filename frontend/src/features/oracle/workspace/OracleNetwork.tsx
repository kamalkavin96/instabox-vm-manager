import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Network, Server, Database, Globe2, Shield, RefreshCw, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useGetOracleHeatWaveByTenancyQuery } from '../heatwave/api/oracleHeatWaveApi';
import { networkPath, vmPath, withQuery } from './api';
import { useRequest } from './useRequest';
import SshAccess, { WorkspaceError } from './SshAccess';
import SecurityEditor,{ type PolicyChoice } from '../network/SecurityEditor';
import { Stat, Warning } from '../shared/components/OracleDashboard';

type Rule={direction:string;policy:string;protocol:string;peer:string;peerType:string;min:number|null;max:number|null;stateless:boolean};
type Interface={region:string;securityListIds:string[];nsgIds:string[];vnicId:string;name:string;publicIp:string|null;privateIp:string|null;subnetId:string;subnetName:string;cidr:string;vcnId:string;vcnName:string;routeTableId:string;routes:{destination:string;destinationType:string;target:string}[];rules:Rule[];publicIpProhibited:boolean};
type Host={id:string;name:string;compartmentId:string;region:string;state:string;publicIp:string|null;privateIp:string|null;subnetId:string|null};
const protocol=(p:string)=>(({ '6':'TCP','17':'UDP','1':'ICMP','58':'ICMPv6','all':'All' } as Record<string,string>)[p]??p);
const ports=(rule:Rule)=>rule.min==null?'Any / N/A':rule.min===rule.max?String(rule.min):`${rule.min}–${rule.max}`;
const publicRule=(r:Rule)=>r.direction==='INGRESS'&&['0.0.0.0/0','::/0'].includes(r.peer);
function RuleTable({rules}:{rules:Rule[]}){
  const [filter,setFilter]=useState('');
  const rows=rules.filter(r=>[r.direction,r.policy,r.peer,protocol(r.protocol),ports(r)].join(' ').toLowerCase().includes(filter.toLowerCase()));
  return <div className="space-y-2"><Input className="h-7 max-w-xs" placeholder="Filter security rules…" value={filter} onChange={e=>setFilter(e.target.value)}/><div className="overflow-auto rounded border"><table className="w-full text-left text-xs"><thead className="bg-muted/40 text-muted-foreground"><tr>{['Direction','Policy','Protocol','Destination ports','Source / destination','Mode'].map(x=><th className="p-2 font-medium" key={x}>{x}</th>)}</tr></thead><tbody className="divide-y">{rows.map((r,i)=><tr key={i}><td className="p-2">{r.direction}</td><td className="max-w-64 break-all p-2">{r.policy}</td><td className="p-2">{protocol(r.protocol)}</td><td className="p-2">{ports(r)}</td><td className="max-w-64 break-all p-2">{r.peer} <span className="text-muted-foreground">({r.peerType})</span>{publicRule(r)&&<span className="ml-1 text-amber-600">Any source</span>}</td><td className="p-2">{r.stateless?'Stateless':'Stateful'}</td></tr>)}</tbody></table>{!rows.length&&<p className="p-2 text-muted-foreground">No matching rules.</p>}</div></div>;
}
function AttachedPolicies({tenancyId,iface}:{tenancyId:string;iface:Interface}){
  const [selected,setSelected]=useState('');
  const choices:PolicyChoice[]=[...(iface.securityListIds??[]).map(id=>({id,name:'Security list '+id.slice(-10),kind:'list' as const})),...(iface.nsgIds??[]).map(id=>({id,name:'NSG '+id.slice(-10),kind:'nsg' as const}))];
  const active=choices.find(c=>c.id===selected);
  return <div className="space-y-2"><label className="block text-xs">Manage attached policy<select className="oracle-select max-w-md" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose security list or NSG</option>{choices.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>{active&&<SecurityEditor key={active.id} tenancy={tenancyId} region={iface.region} choice={active}/>}</div>;
}
function useInterfaces(tenancyId:string,instanceId:string){
  return useRequest<Interface[]>(instanceId?networkPath(tenancyId)+'/instances/'+encodeURIComponent(instanceId):null);
}
export function InstanceNetwork({tenancyId,instanceId}:{tenancyId:string;instanceId:string}){
  const state=useInterfaces(tenancyId,instanceId);
  return <section className="space-y-3"><div className="flex flex-wrap items-center gap-2"><h3 className="mr-auto text-sm font-semibold">Live OCI interfaces and policies</h3><Button size="sm" variant="outline" disabled={state.loading} onClick={state.refresh}><RefreshCw className="size-3.5"/>Refresh</Button></div>
    {state.error&&<WorkspaceError message={state.error} retry={state.refresh}/>}
    {state.loading&&<p className="text-sm text-muted-foreground">Discovering VNIC, subnet, network security group and route configuration…</p>}
    {state.data?.map(v=><article key={v.vnicId} className="space-y-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-2"><Network className="size-4 text-sky-500"/><h4 className="text-sm font-medium">{v.name||'Network interface'}</h4><span className="ml-auto text-xs text-muted-foreground">{v.publicIp?'Public IP assigned':'No public IP'}</span></div>
      <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">{[['VCN',v.vcnName],['Subnet',v.subnetName],['CIDR',v.cidr],['Private IP',v.privateIp],['Public IP',v.publicIp],['Subnet prohibits public IPs',v.publicIpProhibited?'Yes':'No']].map(([label,value])=><div key={label} className="rounded border p-2"><p className="text-muted-foreground">{label}</p><p className="break-all font-medium">{value||'—'}</p></div>)}</div>
      <p className="rounded bg-muted/30 p-2 text-xs">{v.publicIp?'A public address is assigned.':'This interface has no direct public address.'} {v.rules.some(publicRule)?'An ingress policy allows an unrestricted source for at least one protocol/port.':'No unrestricted-source ingress rule was returned.'} Routes, host firewall and application binding still determine actual reachability.</p>
      <details open><summary className="mb-2 cursor-pointer text-sm font-medium"><Shield className="mr-1 inline size-4"/>Security rules ({v.rules.length})</summary><RuleTable rules={v.rules}/></details><AttachedPolicies tenancyId={tenancyId} iface={v}/>
      <details><summary className="cursor-pointer text-sm font-medium">Route table ({v.routes.length})</summary><div className="space-y-1 pt-2">{v.routes.map((r,i)=><div key={i} className="rounded border p-2 text-xs"><span>{r.destination} · {r.destinationType}</span><span className="block break-all text-muted-foreground">Target: {r.target}</span></div>)}</div></details>
    </article>)}
    {!state.loading&&!state.error&&!state.data?.length&&<p className="rounded border p-3 text-sm">No network interfaces discovered. Synchronize the instance and verify OCI permissions.</p>}
  </section>;
}
function ListenerTable({tenancyId,instanceId,publicIp,privateIp}:{tenancyId:string;instanceId:string;publicIp:string|null;privateIp:string|null}){
  const state=useRequest<{listeners:string;mounts:string}>(vmPath(tenancyId,instanceId)+'/host');
  const network=useInterfaces(tenancyId,instanceId);
  const [webProtocol,setWebProtocol]=useState('suggested');
  const [filter,setFilter]=useState('');
  const [binding,setBinding]=useState('all');
  const rows=useMemo(()=> (state.data?.listeners??'').split('\n').flatMap(line=>{
    const parts=line.trim().split(/\s+/);const local=parts[4];const m=local?.match(/:(\d+)$/);
    if(!m||!['tcp','udp'].includes(parts[0]))return [];
    return [{kind:parts[0],address:local.slice(0,-m[0].length),port:Number(m[1])}];
  }),[state.data]);
  const suggested=(port:number)=>[443,8443].includes(port)?'https':[80,3000,4200,5000,8000,8080,8081,9090].includes(port)?'http':'';
  const publicInterfaces=(network.data??[]).filter(v=>v.publicIp&&v.publicIp===publicIp);
  const isLoopback=(address:string)=>address==='[::1]'||address==='::1'||address.startsWith('127.');
  const visible=rows.filter(r=> (binding==='all'||(binding==='local'?isLoopback(r.address):!isLoopback(r.address)))&&[r.kind,r.address,r.port].join(' ').toLowerCase().includes(filter.toLowerCase()));
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-2"><h3 className="mr-auto text-sm font-medium">Listening sockets (SSH)</h3><select aria-label="Browser link protocol" className="rounded border bg-background px-2 py-1 text-xs" value={webProtocol} onChange={e=>setWebProtocol(e.target.value)}><option value="suggested">Suggest HTTP/HTTPS</option><option value="http">HTTP</option><option value="https">HTTPS</option></select><Button size="sm" variant="outline" disabled={state.loading||network.loading} onClick={()=>{state.refresh();network.refresh();}}>Refresh</Button></div>
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4"><Stat icon={Network} label="Listening sockets" value={state.data?rows.length:'—'}/><Stat icon={Shield} label="Loopback only" value={state.data?rows.filter(r=>isLoopback(r.address)).length:'—'} tone="green"/><Stat icon={Server} label="Network bound" value={state.data?rows.filter(r=>!isLoopback(r.address)).length:'—'} tone="violet"/><Stat icon={Globe2} label="Public IP" value={publicIp??'None'} tone="amber"/></div>
    <div className="flex flex-wrap gap-2"><Input className="max-w-xs" placeholder="Filter by port, protocol or address" value={filter} onChange={e=>setFilter(e.target.value)}/><select className="oracle-select max-w-44" aria-label="Binding filter" value={binding} onChange={e=>setBinding(e.target.value)}><option value="all">All listeners</option><option value="local">Loopback</option><option value="network">Network bound</option></select></div>
    {state.error&&<WorkspaceError message={state.error} retry={state.refresh}/>}
    {network.error&&<WorkspaceError message={'Cloud rules: '+network.error} retry={network.refresh}/>}
    {state.loading&&<p className="text-xs text-muted-foreground">Collecting listening ports…</p>}
    <div className="overflow-auto rounded border"><table className="w-full text-left text-xs"><thead className="bg-muted/40"><tr>{['Protocol','Bind address','Port','Ingress policy match','Endpoint'].map(x=><th className="p-2 font-medium" key={x}>{x}</th>)}</tr></thead><tbody className="divide-y">{visible.map((r,i)=>{
      const local=['127.0.0.1','[::1]','::1'].includes(r.address)||r.address.startsWith('127.');
      const bindPublic=publicInterfaces.some(v=>r.address==='0.0.0.0'||r.address==='*'||r.address===v.privateIp);
      const matches=(network.data??[]).flatMap(v=>v.rules).filter(rule=>rule.direction==='INGRESS'&&(rule.protocol==='all'||rule.protocol===(r.kind==='tcp'?'6':'17'))&&(rule.min==null||(r.port>=rule.min&&r.port<=(rule.max??rule.min))));
      const publicMatch=publicInterfaces.flatMap(v=>v.rules).some(rule=>publicRule(rule)&&(rule.protocol==='all'||rule.protocol===(r.kind==='tcp'?'6':'17'))&&(rule.min==null||(r.port>=rule.min&&r.port<=(rule.max??rule.min))));
      const cloud=local?'Loopback only':!network.data?'Unknown':publicMatch&&bindPublic?'Potential public exposure':matches.length?'Rule match (source restricted or other interface)':'No matching ingress rule';
      const host=local?null:publicIp&&bindPublic?publicIp:privateIp&&(r.address===privateIp||r.address==='0.0.0.0'||r.address==='*')?privateIp:null;
      const endpoint=host?`${host}:${r.port}`:'';
      const scheme=r.kind==='tcp'?(webProtocol==='suggested'?suggested(r.port):webProtocol):'';
      return <tr key={i}><td className="p-2 uppercase">{r.kind}</td><td className="p-2 font-mono">{r.address}</td><td className="p-2 font-mono">{r.port}</td><td className="p-2">{cloud}</td><td className="p-2">{endpoint&&<div className="flex items-center gap-2"><Button size="xs" variant="ghost" onClick={()=>void navigator.clipboard.writeText(endpoint)}>{endpoint}</Button>{scheme&&<a className="inline-flex items-center gap-1 underline" href={`${scheme}://${endpoint}`} target="_blank" rel="noreferrer">Open {scheme.toUpperCase()} <ExternalLink className="size-3"/></a>}{!scheme&&r.kind==='tcp'&&<a className="inline-flex items-center gap-1 underline" href={`http://${endpoint}`} target="_blank" rel="noreferrer">Try HTTP <ExternalLink className="size-3"/></a>}</div>}</td></tr>;
    })}</tbody></table></div>
    {!state.loading&&!state.error&&!rows.length&&<p className="text-xs text-muted-foreground">No listening sockets returned.</p>}
    <Warning>Opening a public host and port is possible for TCP web services. HTTP/HTTPS links are suggestions, not reachability tests. OS firewall, routing, source CIDR and bind address still matter.</Warning>
  </div>;
}
export function OraclePorts(props:{tenancyId:string;instanceId:string;publicIp:string|null;privateIp:string|null}){
  return <div className="space-y-4"><SshAccess tenancyId={props.tenancyId} instanceId={props.instanceId}><ListenerTable {...props}/></SshAccess><InstanceNetwork tenancyId={props.tenancyId} instanceId={props.instanceId}/></div>;
}
export function NetworkTopology({tenancyId,compartmentId}:{tenancyId:string;compartmentId?:string}){
  const query=useRequest<Host[]>(compartmentId?withQuery(networkPath(tenancyId)+'/hosts',{compartmentId}):networkPath(tenancyId)+'/hosts');
  const db=useGetOracleHeatWaveByTenancyQuery(tenancyId);
  const [selected,setSelected]=useState('');
  const [filter,setFilter]=useState('');
  const all=query.data??[];
  const match=(s:string)=>s.toLowerCase().includes(filter.toLowerCase());
  const hosts=all.filter(h=>match([h.name,h.region,h.privateIp,h.publicIp].join(' ')));
  const databases=(db.currentData??[]).filter(x=>x.lifecycleState!=='DELETED'&&(!compartmentId||x.compartmentId===compartmentId)&&match([x.displayName,x.region,x.ipAddress].join(' ')));
  const groups=new Map<string,{region:string;subnet:string;hosts:Host[];databases:typeof databases}>();
  function group(region:string,subnet:string|null){const key=region+':'+(subnet||'unknown');let g=groups.get(key);if(!g){g={region,subnet:subnet||'Unresolved subnet',hosts:[],databases:[]};groups.set(key,g);}return g;}
  hosts.forEach(h=>group(h.region,h.subnetId).hosts.push(h));databases.forEach(d=>group(d.region,d.subnetId).databases.push(d));
  const active=all.find(h=>h.id===selected);
  return <div className="space-y-3"><div className="flex flex-wrap items-center gap-2"><h3 className="mr-auto text-sm font-semibold">Network topology</h3><Input className="h-7 max-w-xs" placeholder="Find host or IP…" value={filter} onChange={e=>setFilter(e.target.value)}/><Button size="sm" variant="outline" disabled={query.loading} onClick={()=>{query.refresh();void db.refetch();}}>Refresh</Button></div>
    {query.error&&<WorkspaceError message={query.error} retry={query.refresh}/>}
    {db.isError&&<WorkspaceError message="Unable to load database inventory" retry={()=>void db.refetch()}/>}
    <div className="rounded-lg border bg-muted/20 p-3"><div className="mx-auto flex w-fit items-center gap-2 rounded border bg-card px-3 py-2 text-xs"><Globe2 className="size-4"/>Tenancy network inventory</div><div className="mx-auto h-4 w-px bg-border"/><div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
    {[...groups.entries()].map(([key,g])=><section key={key} className="rounded border bg-card p-2"><div className="flex gap-2"><Network className="mt-0.5 size-4 shrink-0 text-muted-foreground"/><div className="min-w-0"><p className="text-xs font-medium">{g.region}</p><p title={g.subnet} className="truncate text-[10px] text-muted-foreground">{g.subnet}</p></div></div><div className="ml-2 mt-2 space-y-1 border-l pl-2">{g.hosts.map(h=><button key={h.id} onClick={()=>setSelected(h.id)} className={`flex w-full min-w-0 items-center gap-2 rounded border p-2 text-left ${h.id===selected?'border-primary bg-muted':'hover:bg-muted/50'}`}><Server className="size-4 shrink-0 text-blue-500"/><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{h.name}</p><p className="break-all text-[10px] text-muted-foreground">{h.privateIp??'No private IP'}{h.publicIp?' · '+h.publicIp:''}</p></div><span className="text-[10px]">{h.state}</span></button>)}{g.databases.map(d=><Link key={d.dbSystemId} to={`/oracle/heatwave/${encodeURIComponent(tenancyId)}/${encodeURIComponent(d.dbSystemId)}`} className="flex min-w-0 items-center gap-2 rounded border p-2 hover:bg-muted/50"><Database className="size-4 text-violet-500"/><div className="min-w-0"><p className="truncate text-xs font-medium">{d.displayName}</p><p className="text-[10px] text-muted-foreground">{d.ipAddress??'—'}{d.port?':'+d.port:''}</p></div></Link>)}</div></section>)}
    </div>{!groups.size&&<p className="text-center text-xs text-muted-foreground">{query.loading?'Loading topology…':'No matching synchronized resources'}</p>}</div>
    <p className="text-xs text-muted-foreground">Grouped by known primary subnet and region, not verified connectivity. Select a VM for live VCN, routes and permitted port ranges across all VNICs.</p>
    {active&&<div className="space-y-3 rounded border p-3"><div className="flex items-center justify-between"><h3 className="text-sm font-medium">{active.name}</h3><Button size="sm" variant="outline" asChild><Link to={`/oracle/instances/${encodeURIComponent(tenancyId)}/${encodeURIComponent(active.id)}`}>Open instance</Link></Button></div><InstanceNetwork key={active.id} tenancyId={tenancyId} instanceId={active.id}/></div>}
  </div>;
}
