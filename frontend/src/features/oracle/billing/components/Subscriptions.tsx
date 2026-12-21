import { useOraclePages } from '../../shared/useOraclePages';
import { Panel, Status, Warning } from '../../shared/components/OracleDashboard';
import { Button } from '@/components/ui/button';
import { billPath } from '../billing.utils';
export default function Subscriptions({tenancy}:{tenancy:string}){
  const data=useOraclePages<Record<string,unknown>>(billPath(tenancy)+'/subscriptions',{});
  return <Panel title="Owned tenancy subscriptions" action={<Button size="sm" variant="outline" onClick={data.refresh}>Refresh</Button>}><Warning>Subscription discovery depends on the account's contract and IAM permissions. This is not the invoice or payment history.</Warning><Status loading={data.loading} error={data.error} refresh={data.refresh} empty={!data.rows.length}/>{data.truncated&&<Warning>More subscription rows exist.</Warning>}<div className="grid gap-3 lg:grid-cols-2">{data.rows.map((s,i)=><section className="min-w-0 rounded-md border p-3" key={i}><h3 className="mb-2 font-medium text-sm">{String(s.displayName??s.subscriptionId??s.id??'Subscription')}</h3>{Object.entries(s).filter(([,v])=>v!=null&&typeof v!=='object').map(([k,v])=><div className="oracle-detail-row text-xs" key={k}><span className="text-muted-foreground">{k}</span><span className="break-all">{String(v)}</span></div>)}</section>)}</div></Panel>;
}
