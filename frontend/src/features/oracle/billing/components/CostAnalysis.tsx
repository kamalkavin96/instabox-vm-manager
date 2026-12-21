import { useState } from 'react';
import { CalendarDays, Download, RefreshCw, TrendingUp, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Bars, Panel, Stat, Status, Trend, Warning } from '../../shared/components/OracleDashboard';
import { useOraclePages } from '../../shared/useOraclePages';
import { billPath, day, exportUsage, groups, money, monthBounds, totals } from '../billing.utils';
import type { UsageRow } from '../billing.types';

const dimensions=[['total','Total'],['service','Service'],['region','Region'],['compartmentId','Compartment'],['resourceId','Resource'],['skuName','SKU'],['unit','Unit'],['subscriptionId','Subscription']];
function dimensionValue(row:UsageRow,dimension:string){return dimension==='skuName'?row.sku:dimension==='service'?row.service:dimension==='region'?row.region:dimension==='compartmentId'?row.compartmentId:dimension==='resourceId'?row.resourceId:dimension==='unit'?row.unit:dimension==='subscriptionId'? row.subscriptionId:'Total';}
export function BillingOverview({tenancy,rate}:{tenancy:string;rate:number}){
  const [start]=monthBounds();const [previousStart,previousEnd]=monthBounds(-1);
  const today=day(new Date());const end=today>start?today:day(new Date(Date.now()+86400000));
  const current=useOraclePages<UsageRow>(billPath(tenancy)+'/usage',{start,end,dimension:'service'});
  const previous=useOraclePages<UsageRow>(billPath(tenancy)+'/usage',{start:previousStart,end:previousEnd,dimension:'total'});
  const forecast=useOraclePages<UsageRow>(today>start?billPath(tenancy)+'/usage':null,{start:day(new Date(Date.now()-60*86400000)),end:today,dimension:'total',forecast:'true'});
  const summary=(rows:UsageRow[],projected=false)=>[...totals(rows,projected)].map(([currency,value])=>money(value,currency,rate)).join(' · ')||'No data';
  const currencies=[...new Set(current.rows.flatMap(r=>r.currency?[r.currency]:[]))];
  const label=(state:typeof current,projected=false)=>state.loading?'Loading…':state.error?'Unavailable':state.truncated?'Partial data':summary(state.rows,projected);
  return <div className="space-y-3">
    <div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">UTC · {start} to {end} (exclusive) · Latest fetch {current.fetchedAt?new Date(current.fetchedAt).toLocaleString():'—'}</p><Button size="sm" variant="outline" onClick={()=>{current.refresh();previous.refresh();forecast.refresh();}}><RefreshCw className="size-4"/>Refresh</Button></div>
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      <Stat icon={Wallet} label="Month to date" value={label(current)} detail="Reported spend" tone="green"/>
      <Stat icon={CalendarDays} label="Previous calendar month" value={label(previous)} tone="violet"/>
      <Stat icon={TrendingUp} label="Remaining month forecast" value={today===start?'Not yet available':label(forecast,true)} detail="OCI forecast; not final bill" tone="amber"/>
    </div>
    {[current,previous,forecast].map((x,i)=>x.error||x.truncated?<div key={i}>{x.error?<Status error={['Current period: ','Previous period: ','Forecast: '][i]+x.error} refresh={x.refresh}/>:<Warning>More rows exist. Narrow your query to get a complete result.</Warning>}</div>:null)}
    {currencies.map(c=>{const rows=current.rows.filter(r=>r.currency===c&&!r.forecast);return <div key={c} className="grid gap-3 lg:grid-cols-2"><Panel title={'Daily reported cost · '+c}><Trend rows={groups(rows,r=>(r.start?.slice(0,10)??'Unknown')).sort((a,b)=>a.label.localeCompare(b.label))} format={v=>money(v,c,rate)}/></Panel><Panel title={'Cost by service · '+c}><Bars rows={groups(rows,r=>r.service??'Unspecified').sort((a,b)=>b.value-a.value).slice(0,12)} format={v=>money(v,c,rate)}/></Panel></div>})}
    <Status loading={current.loading} empty={!current.rows.length&&!current.error}/>
    {rate<=0&&<p className="text-xs text-muted-foreground">Enter a USD/INR rate above to show equivalent values. Original OCI currencies are not combined.</p>}
  </div>;
}
export default function CostAnalysis({tenancy,rate}:{tenancy:string;rate:number}){
  const [monthStart]=monthBounds();
  const [start,setStart]=useState(monthStart);
  const [end,setEnd]=useState(day(new Date(Date.now()+86400000)));
  const [dimension,setDimension]=useState('service');
  const [granularity,setGranularity]=useState('DAILY');
  const [quantities,setQuantities]=useState(false);
  const [applied,setApplied]=useState({start,end,dimension,granularity,quantities:String(quantities)});
  const [filter,setFilter]=useState('');
  const [page,setPage]=useState(0);
  const data=useOraclePages<UsageRow>(billPath(tenancy)+'/usage',applied);
  const isUsage=applied.quantities==='true';
  const rows=data.rows.filter(r=>JSON.stringify(r).toLowerCase().includes(filter.toLowerCase()));
  const currencies=[...new Set(rows.flatMap(r=>r.currency?[r.currency]:[]))];
  return <div className="space-y-3">
    <form className="flex flex-wrap items-end gap-2 rounded-lg border bg-card p-3" onSubmit={e=>{e.preventDefault();setPage(0);setApplied({start,end,dimension,granularity,quantities:String(quantities)});}}>
      <label className="text-xs">Start (UTC)<Input required type="date" className="mt-1" value={start} onChange={e=>setStart(e.target.value)}/></label>
      <label className="text-xs">End (exclusive)<Input required type="date" className="mt-1" value={end} onChange={e=>setEnd(e.target.value)}/></label>
      <label className="text-xs">Group by<select className="oracle-select mt-1" value={dimension} onChange={e=>setDimension(e.target.value)}>{dimensions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label className="text-xs">Granularity<select className="oracle-select mt-1" value={granularity} onChange={e=>setGranularity(e.target.value)}><option value="DAILY">Daily</option><option value="MONTHLY">Monthly</option></select></label>
      <label className="text-xs">Measure<select className="oracle-select mt-1" value={String(quantities)} onChange={e=>setQuantities(e.target.value==='true')}><option value="false">Cost</option><option value="true">Usage quantity</option></select></label>
      <Button size="sm" disabled={data.loading}>Apply</Button><Button type="button" size="sm" variant="outline" onClick={()=>{setPage(0);data.refresh();}}><RefreshCw className="size-4"/>Refresh</Button>
    </form>
    {data.truncated&&<Warning>Only the first 10 pages are displayed. The totals below are partial; choose a smaller date range.</Warning>}
    <Status loading={data.loading} error={data.error} refresh={data.refresh} empty={!data.rows.length}/>
    {!isUsage&&currencies.map(c=><Panel key={c} title={'Cost distribution · '+c}><Bars rows={groups(rows.filter(r=>r.currency===c),r=>dimensionValue(r,applied.dimension)??'Unspecified').sort((a,b)=>b.value-a.value).slice(0,15)} format={v=>money(v,c,rate)}/></Panel>)}
    <Panel title={`${isUsage?'Usage':'Cost'} records (${rows.length})`} action={<Button size="sm" variant="outline" disabled={!rows.length} onClick={()=>exportUsage(rows)}><Download className="size-4"/>CSV</Button>}>
      <Input className="max-w-xs" placeholder="Search returned records" value={filter} onChange={e=>{setFilter(e.target.value);setPage(0);}}/>
      <div className="overflow-auto"><table className="oracle-table"><thead><tr>{['Start UTC','Group','SKU','Usage','Unit','Cost'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.slice(page*50,(page+1)*50).map((r,i)=><tr key={i}><td>{(r.start?.slice(0,10)??'Unknown')}</td><td className="max-w-64 break-all">{dimensionValue(r,applied.dimension)??'—'}</td><td>{r.sku??'—'}</td><td>{r.quantity??'—'}</td><td>{r.unit??'—'}</td><td>{money(r.amount,r.currency,rate)}</td></tr>)}</tbody></table></div>
      <div className="flex items-center justify-end gap-2 text-xs"><Button size="sm" variant="outline" disabled={!page} onClick={()=>setPage(p=>p-1)}>Previous</Button><span>Page {page+1} / {Math.max(1,Math.ceil(rows.length/50))}</span><Button size="sm" variant="outline" disabled={(page+1)*50>=rows.length} onClick={()=>setPage(p=>p+1)}>Next</Button></div>
    </Panel>
  </div>;
}
