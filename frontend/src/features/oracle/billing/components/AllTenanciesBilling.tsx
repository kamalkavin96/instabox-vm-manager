import { useEffect,useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Panel, Stat, Status, Warning } from '../../shared/components/OracleDashboard';
import { request,withQuery,errorText } from '../../workspace/api';
import type { OraclePage } from '../../shared/useOraclePages';
import type { OracleTenancy } from '../../tenancies/types/tenancy.types';
import type { UsageRow } from '../billing.types';
import { billPath,day,money,monthBounds,totals } from '../billing.utils';

type Result={id:string;name:string;costs:[string,number][];error?:string};
export default function AllTenanciesBilling({tenancies,rate}:{tenancies:OracleTenancy[];rate:number}){
  const [results,setResults]=useState<Result[]>([]);
  const [revision,setRevision]=useState(0);
  const [loading,setLoading]=useState(true);
  const key=JSON.stringify(tenancies.map(t=>[t.tenancyId,t.accountName]));
  useEffect(()=>{
    const controller=new AbortController();
    const accounts=JSON.parse(key) as [string,string][];
    const [start]=monthBounds();const today=day(new Date());const end=today>start?today:day(new Date(Date.now()+86400000));
    setResults([]);setLoading(true);
    let index=0;
    async function worker(){
      while(index<accounts.length&&!controller.signal.aborted){
        const [id,name]=accounts[index++];let page:string|undefined;const rows:UsageRow[]=[];let pages=0;
        try{
          do{
            const response=await request<OraclePage<UsageRow>>(withQuery(billPath(id)+'/usage',{start,end,dimension:'total',...(page?{page}:{})}),{signal:controller.signal});
            rows.push(...response.items);page=response.nextPage??undefined;pages++;
          }while(page&&pages<10&&!controller.signal.aborted);
          if(!controller.signal.aborted)setResults(old=>[...old,{id,name,costs:[...totals(rows)],error:page?'Incomplete result (page limit reached)':undefined}]);
        }catch(e){if(!controller.signal.aborted)setResults(old=>[...old,{id,name,costs:[],error:errorText(e)}]);}
      }
    }
    void Promise.all([worker(),worker()]).then(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[key,revision]);
  const valid=results.filter(r=>!r.error&&r.costs.length>0);
  const currencies=new Map<string,number>();valid.forEach(r=>r.costs.forEach(([c,v])=>currencies.set(c,(currencies.get(c)??0)+v)));
  return <div className="space-y-3"><div className="flex justify-between items-center gap-2"><p className="text-xs text-muted-foreground">{results.length} / {tenancies.length} accounts queried · current month UTC</p><Button size="sm" variant="outline" disabled={loading} onClick={()=>setRevision(v=>v+1)}>Refresh all</Button></div><div className="grid gap-2 sm:grid-cols-3"><Stat label="Connected tenancies" value={tenancies.length}/><Stat label="Accounts with complete costs" value={valid.length} tone="green"/><Stat label="Subtotal by reported currency" value={[...currencies].map(([c,v])=>money(v,c,rate)).join(' · ')||'—'} tone="violet"/></div>{(loading||valid.length<tenancies.length)&&<Warning>Subtotal includes only accounts with a complete, nonempty response; it is not a verified combined invoice. Currencies are kept separate.</Warning>}<Panel title="Spend by tenancy"><Status loading={loading&&results.length===0} empty={!loading&&!results.length}/><div className="overflow-auto"><table className="oracle-table"><thead><tr><th>Account</th><th>Reported cost</th><th>Read status</th></tr></thead><tbody>{results.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(r=><tr key={r.id}><td><Link className="text-sky-600 hover:underline" to={'/oracle/billing?tenancyId='+encodeURIComponent(r.id)}>{r.name}</Link></td><td>{r.costs.map(([c,v])=>money(v,c,rate)).join(' · ')||'—'}</td><td className={r.error?'text-destructive':'text-muted-foreground'}>{r.error??(r.costs.length?'Complete response':'No reported data')}</td></tr>)}</tbody></table></div></Panel></div>;
}
