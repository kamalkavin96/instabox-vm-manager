import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Panel, Status, Warning } from '../../shared/components/OracleDashboard';
import { useOraclePages } from '../../shared/useOraclePages';
import { withQuery } from '../../workspace/api';
import { useRequest } from '../../workspace/useRequest';
import { billPath } from '../billing.utils';
import type { Availability,LimitValue,LimitService } from '../billing.types';
export default function Limits({tenancy,initialRegion}:{tenancy:string;initialRegion:string}){
  const [region,setRegion]=useState(initialRegion);
  const [appliedRegion,setAppliedRegion]=useState(initialRegion);
  const [service,setService]=useState('');
  const [filter,setFilter]=useState('');
  const [active,setActive]=useState<LimitValue|null>(null);
  const path=billPath(tenancy);
  const services=useOraclePages<LimitService>(path+'/limits/services',{region:appliedRegion});
  const limits=useOraclePages<LimitValue>(service?path+'/limits':null,{region:appliedRegion,service});
  const availability=useRequest<Availability>(active?withQuery(path+'/limits/availability',{region:appliedRegion,service,limit:active.name,...(active.availabilityDomain?{ad:active.availabilityDomain}:{})}):null);
  return <div className="space-y-3"><Warning>Service limits and quotas are not Always Free allowances. Availability may be unsupported for specific limits.</Warning>
    <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();setAppliedRegion(region);setService('');setActive(null);}}><label className="text-xs">Region<Input required value={region} onChange={e=>setRegion(e.target.value)}/></label><Button size="sm">Apply</Button></form>
    <Status loading={services.loading} error={services.error} refresh={services.refresh}/>
    <label className="block text-xs">Service<select className="oracle-select max-w-sm" value={service} onChange={e=>{setService(e.target.value);setActive(null);}}><option value="">Select service</option>{services.rows.map(s=><option key={s.name} value={s.name}>{s.description||s.name}</option>)}</select></label>
    {service&&<Panel title="Regional service limits"><Input className="max-w-xs" placeholder="Filter limits" value={filter} onChange={e=>setFilter(e.target.value)}/><Status loading={limits.loading} error={limits.error} refresh={limits.refresh} empty={!limits.rows.length}/>{limits.truncated&&<Warning>More limits exist; results are capped.</Warning>}<div className="max-h-[65vh] overflow-auto"><table className="oracle-table"><thead><tr><th>Name</th><th>Scope</th><th>Limit</th><th/></tr></thead><tbody>{limits.rows.filter(x=>x.name.includes(filter.toLowerCase())).map(x=><tr key={x.name+'-'+x.availabilityDomain}><td>{x.name}</td><td>{x.availabilityDomain||x.scopeType}</td><td>{x.value}</td><td><Button variant="outline" size="xs" onClick={()=>setActive(x)}>Availability</Button></td></tr>)}</tbody></table></div></Panel>}
    {active&&<Panel title={active.name}><Status loading={availability.loading} error={availability.error} refresh={availability.refresh}/>{availability.data&&<div className="grid gap-2 sm:grid-cols-3 text-sm"><span>Used: <strong>{availability.data.used??'—'}</strong></span><span>Available: <strong>{availability.data.available??'—'}</strong></span><span>Quota: <strong>{availability.data.quota??'—'}</strong></span></div>}</Panel>}
  </div>;
}
