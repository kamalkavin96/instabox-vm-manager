import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useGetOracleTenanciesQuery } from '../tenancies/api/oracleTenancyApi';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Input } from '@/components/ui/input';
import { Tabs,TabsList,TabsTrigger,TabsContent } from '@/components/ui/tabs';
import { Status } from '../shared/components/OracleDashboard';
import CostAnalysis,{ BillingOverview } from './components/CostAnalysis';
import Budgets from './components/Budgets';
import Limits from './components/Limits';
import FreeTier from './components/FreeTier';
import Reports from './components/Reports';
import Subscriptions from './components/Subscriptions';
import AllTenanciesBilling from './components/AllTenanciesBilling';

export default function BillingPage(){
  const tenancies=useGetOracleTenanciesQuery();
  const [params,setParams]=useSearchParams();
  const [rateText,setRateText]=useState('');
  const rate=Number(rateText)>0&&Number.isFinite(Number(rateText))?Number(rateText):0;
  const selected=(tenancies.currentData??[]).find(x=>x.tenancyId===params.get('tenancyId'))??tenancies.currentData?.[0];
  const [tab,setTab]=useState('overview');
  const all=params.get('tenancyId')==='all';
  const tabs=[['overview','Overview'],['analysis','Cost & usage'],['free','Free Tier'],['limits','Service limits'],['budgets','Budgets & alerts'],['subscriptions','Subscriptions'],['reports','Cost reports']];
  return <div className="oracle-density space-y-3"><AppPageHeader title="Billing & usage" subtitle="OCI expenditure, resource consumption and budgets"/>
    <Status loading={tenancies.isLoading} error={tenancies.isError?'Unable to load tenancies':undefined} refresh={()=>void tenancies.refetch()} empty={!selected}/>
    {selected&&<><div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3"><label className="text-xs">Tenancy<select className="oracle-select mt-1 min-w-52" value={all?'all':selected.tenancyId} onChange={e=>setParams({tenancyId:e.target.value})}><option value="all">All tenancies</option>{tenancies.currentData?.map(t=><option key={t.tenancyId} value={t.tenancyId}>{t.accountName}</option>)}</select></label><label className="text-xs">INR per USD (optional estimate)<Input className="mt-1 max-w-44" type="number" min="0" step=".01" value={rateText} onChange={e=>setRateText(e.target.value)} placeholder="Enter verified rate"/></label><p className="text-xs text-muted-foreground">Billing data can be delayed. FX conversions are estimates, not invoice values.</p></div>
    {all?<AllTenanciesBilling tenancies={tenancies.currentData??[]} rate={rate}/>:<Tabs value={tab} onValueChange={setTab} key={selected.tenancyId}><TabsList variant="line" className="oracle-tabs">{tabs.map(([id,label])=><TabsTrigger value={id} key={id}>{label}</TabsTrigger>)}</TabsList>
      <TabsContent value="overview">{tab==='overview'&&<BillingOverview tenancy={selected.tenancyId} rate={rate}/>}</TabsContent>
      <TabsContent value="analysis">{tab==='analysis'&&<CostAnalysis tenancy={selected.tenancyId} rate={rate}/>}</TabsContent>
      <TabsContent value="free">{tab==='free'&&<FreeTier tenancy={selected.tenancyId} home={selected.homeRegionName||selected.region}/>}</TabsContent>
      <TabsContent value="limits">{tab==='limits'&&<Limits tenancy={selected.tenancyId} initialRegion={selected.region}/>}</TabsContent>
      <TabsContent value="budgets">{tab==='budgets'&&<Budgets tenancy={selected.tenancyId} rate={rate}/>}</TabsContent>
      <TabsContent value="subscriptions">{tab==='subscriptions'&&<Subscriptions tenancy={selected.tenancyId}/>}</TabsContent>
      <TabsContent value="reports">{tab==='reports'&&<Reports tenancy={selected.tenancyId}/>}</TabsContent>
    </Tabs>}</>}
  </div>;
}
