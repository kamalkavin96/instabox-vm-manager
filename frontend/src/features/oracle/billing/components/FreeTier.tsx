import { useGetOracleInstancesByTenancyQuery } from '../../instances/api/oracleInstanceApi';
import { useGetOracleStorageByTenancyQuery } from '../../storage/api/oracleStorageApi';
import { Panel, Progress, Status, Warning } from '../../shared/components/OracleDashboard';
import { Button } from '@/components/ui/button';
export default function FreeTier({tenancy,home}:{tenancy:string;home:string}){
  const compute=useGetOracleInstancesByTenancyQuery(tenancy);
  const storage=useGetOracleStorageByTenancyQuery({tenancyId:tenancy});
  const a1=(compute.currentData??[]).filter(v=>v.region===home&&v.shape==='VM.Standard.A1.Flex'&&!['TERMINATED','TERMINATING'].includes(v.lifecycleState));
  const volumes=(storage.currentData??[]).filter(v=>v.region===home&&['BOOT_VOLUME','BLOCK_VOLUME'].includes(v.resourceType)&&!['TERMINATED','TERMINATING','DELETED'].includes(v.lifecycleState??''));
  const backups=(storage.currentData??[]).filter(v=>v.region===home&&['BOOT_VOLUME_BACKUP','BLOCK_VOLUME_BACKUP'].includes(v.resourceType)&&!['TERMINATED','TERMINATING','DELETED'].includes(v.lifecycleState??''));
  const rows=[
    {label:'A1 provisioned OCPU',value:a1.some(v=>v.ocpus==null)?null:a1.reduce((a,b)=>a+(b.ocpus??0),0),limit:2,unit:'OCPU',query:compute},
    {label:'A1 provisioned memory',value:a1.some(v=>v.memoryInGBs==null)?null:a1.reduce((a,b)=>a+(b.memoryInGBs??0),0),limit:12,unit:'GB',query:compute},
    {label:'Block + boot volume capacity',value:volumes.some(v=>v.sizeInGBs==null)?null:volumes.reduce((a,b)=>a+(b.sizeInGBs??0),0),limit:200,unit:'GB',query:storage},
    {label:'Volume backups',value:backups.length,limit:5,unit:'backups',query:storage},
  ];
  return <div className="space-y-3"><Warning>Inventory estimate only, using the home region ({home}). Oracle documents 1,500 A1 OCPU-hours and 9,000 GB-hours per month, equivalent to about 2 OCPUs / 12 GB continuously. Actual eligibility, hourly usage, other paid resources and billing are not inferred from these counts. <a className="underline" href="https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm" target="_blank" rel="noreferrer">Verify your current allowances</a>.</Warning><div className="flex justify-end"><Button size="sm" variant="outline" onClick={()=>{void compute.refetch();void storage.refetch();}}>Refresh inventory</Button></div><div className="grid gap-3 sm:grid-cols-2">{rows.map(r=><Panel key={r.label} title={r.label}>{r.query.isError?<Status error="Inventory unavailable"/>:r.query.isFetching?<Status loading/>:r.value==null?<Status error="Inventory missing capacity values"/>:<><div className="text-xl font-semibold">{r.value} / {r.limit} {r.unit}</div><Progress value={r.value} max={r.limit}/><p className="text-xs text-muted-foreground">{r.value>r.limit?'Above illustrative allowance':'Within illustrative provisioned capacity'} · synchronized inventory, not billable usage</p></>}</Panel>)}</div></div>;
}
