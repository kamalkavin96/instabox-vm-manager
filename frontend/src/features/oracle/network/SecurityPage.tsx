import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useGetOracleTenanciesQuery } from '../tenancies/api/oracleTenancyApi';
import { useGetOracleCompartmentsByTenancyQuery } from '../compartments/api/oracleCompartmentApi';
import { useOraclePages } from '../shared/useOraclePages';
import { Panel,Status,Warning } from '../shared/components/OracleDashboard';
import SecurityEditor,{ securityPath,SubnetSecurity } from './SecurityEditor';
type Choice={id:string;name:string;vcnId:string;compartmentId:string};
function Scope({tenancy,defaultRegion,initialCompartment,initialSubnet}:{tenancy:string;defaultRegion:string;initialCompartment?:string;initialSubnet?:string}){
  const compartments=useGetOracleCompartmentsByTenancyQuery(tenancy);
  const [region,setRegion]=useState(defaultRegion);
  const [compartment,setCompartment]=useState(initialCompartment??tenancy);
  const [scope,setScope]=useState({region:defaultRegion,compartmentId:initialCompartment??tenancy});
  const [vcn,setVcn]=useState('');
  const [subnet,setSubnet]=useState(initialSubnet??'');
  const [nsg,setNsg]=useState('');
  const base=securityPath(tenancy);
  const vcns=useOraclePages<Choice>(base+'/vcns',scope);
  const subnets=useOraclePages<Choice>(base+'/subnets',{...scope,...(vcn?{vcnId:vcn}:{})});
  const nsgs=useOraclePages<Choice>(base+'/nsgs',{...scope,...(vcn?{vcnId:vcn}:{})});
  const active=nsgs.rows.find(x=>x.id===nsg);
  return <div className="space-y-3"><form className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3" onSubmit={e=>{e.preventDefault();setScope({region,compartmentId:compartment});setVcn('');setSubnet('');setNsg('');}}><label className="text-xs">Region<Input required value={region} onChange={e=>setRegion(e.target.value)}/></label><label className="text-xs">Compartment<select className="oracle-select min-w-48" value={compartment} onChange={e=>setCompartment(e.target.value)}><option value={tenancy}>Root tenancy</option>{(compartments.currentData??[]).filter(x=>!x.rootCompartment&&x.lifecycleState!=='DELETED').map(x=><option key={x.compartmentId} value={x.compartmentId}>{x.name}</option>)}</select></label><Button size="sm">Apply scope</Button></form>
    <Status loading={vcns.loading||subnets.loading||nsgs.loading} error={vcns.error??subnets.error??nsgs.error} refresh={()=>{vcns.refresh();subnets.refresh();nsgs.refresh();}}/>
    {(vcns.truncated||subnets.truncated||nsgs.truncated)&&<Warning>Some lists were capped at 10 pages. Narrow the scope.</Warning>}
    <Warning>Rules can affect multiple VMs, databases and other resources. Review source restrictions and existing connections before changing a shared policy. OCI rules are not OS firewall rules.</Warning>
    <Panel title="Virtual cloud network"><label className="text-xs">VCN filter<select className="oracle-select" value={vcn} onChange={e=>{setVcn(e.target.value);setSubnet('');setNsg('');}}><option value="">All in compartment</option>{vcns.rows.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><div className="grid gap-3 md:grid-cols-2"><label className="text-xs">Subnet security lists<select className="oracle-select" value={subnet} onChange={e=>{setSubnet(e.target.value);setNsg('');}}><option value="">Choose subnet</option>{initialSubnet&&!subnets.rows.some(x=>x.id===initialSubnet)&&<option value={initialSubnet}>Resource subnet</option>}{subnets.rows.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="text-xs">Network security groups<select className="oracle-select" value={nsg} onChange={e=>{setNsg(e.target.value);setSubnet('');}}><option value="">Choose NSG</option>{nsgs.rows.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div></Panel>
    {subnet&&<SubnetSecurity key={scope.region+subnet} tenancy={tenancy} region={scope.region} subnetId={subnet}/>}
    {active&&<SecurityEditor key={scope.region+active.id} tenancy={tenancy} region={scope.region} choice={{id:active.id,name:active.name,kind:'nsg'}}/>}
  </div>;
}
export default function SecurityPage(){
  const [params,setParams]=useSearchParams();const tenants=useGetOracleTenanciesQuery();
  const selected=(tenants.currentData??[]).find(t=>t.tenancyId===params.get('tenancyId'))??tenants.currentData?.[0];
  return <div className="oracle-density space-y-3"><AppPageHeader title="Network security" subtitle="Manage OCI subnet security lists and network security groups"/><Status loading={tenants.isLoading} error={tenants.isError?'Unable to load tenancies':undefined} refresh={()=>void tenants.refetch()} empty={!selected}/>{selected&&<><label className="block text-xs">Tenancy<select className="oracle-select max-w-sm" value={selected.tenancyId} onChange={e=>setParams({tenancyId:e.target.value})}>{tenants.currentData?.map(t=><option value={t.tenancyId} key={t.tenancyId}>{t.accountName}</option>)}</select></label><Scope key={selected.tenancyId} tenancy={selected.tenancyId} defaultRegion={params.get('region')??selected.region} initialCompartment={params.get('compartmentId')??undefined} initialSubnet={params.get('subnetId')??undefined}/></>}</div>;
}
