import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Panel, Pager, Status, prettyBytes } from '../../shared/components/OracleDashboard';
import { useRequest } from '../../workspace/useRequest';
import { url,withQuery } from '../../workspace/api';
import { billPath } from '../billing.utils';
import type { CostReport } from '../billing.types';
import type { OraclePage } from '../../shared/useOraclePages';
export default function Reports({tenancy}:{tenancy:string}){
  const [focus,setFocus]=useState(false);const [page,setPage]=useState('');
  const base=billPath(tenancy)+'/reports';
  const data=useRequest<OraclePage<CostReport>>(withQuery(base,{focus:String(focus),...(page?{page}:{})}));
  return <Panel title="OCI cost reports" action={<Button size="sm" variant="outline" onClick={data.refresh}>Refresh</Button>}><label className="text-xs">Report format<select className="oracle-select max-w-xs" value={String(focus)} onChange={e=>{setFocus(e.target.value==='true');setPage('');}}><option value="false">OCI cost CSV</option><option value="true">FOCUS</option></select></label><Status loading={data.loading} error={data.error} refresh={data.refresh} empty={!data.data?.items.length}/><div className="overflow-auto"><table className="oracle-table"><thead><tr><th>Object</th><th>Modified</th><th>Size</th><th/></tr></thead><tbody>{data.data?.items.map(r=><tr key={r.name}><td className="break-all">{r.name}</td><td>{r.modified?new Date(r.modified).toLocaleString():'—'}</td><td>{r.size==null?'—':prettyBytes(r.size)}</td><td><Button size="sm" variant="outline" asChild><a href={url(withQuery(base+'/download',{name:r.name}))} download><Download className="size-4"/>Download</a></Button></td></tr>)}</tbody></table></div><Pager page={page} next={data.data?.nextPage} onPage={setPage}/></Panel>;
}
