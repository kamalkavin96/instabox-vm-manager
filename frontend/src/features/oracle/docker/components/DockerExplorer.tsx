import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertCircle, Container, Gauge, HardDrive, List, Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import DockerResourceTabs from './DockerResourceTabs';
import DockerFilters from './DockerFilters';
import DockerManagementDialog from './DockerManagementDialog';
import DockerContainerConsole from './DockerContainerConsole';
import DockerResourceWorkspace from './workspace/DockerResourceWorkspace';
import DockerLiveDashboard from './workspace/DockerLiveDashboard';
import DockerContainersTable from './tables/DockerContainersTable';
import DockerImagesTable from './tables/DockerImagesTable';
import DockerNetworksTable from './tables/DockerNetworksTable';
import DockerVolumesTable from './tables/DockerVolumesTable';
import { useDockerFilters } from '../hooks/useDockerFilters';
import { useOracleDockerScope } from '../services/scope';
import { fetchOracleDocker } from '../services/inventory';
import { EMPTY_DOCKER_FLEET } from '../constants/docker.constants';
import { getContainerState, getDockerError } from '../utils/docker.utils';
import type { DockerFleet, DockerManagementTarget, DockerResourceType } from '../types/docker.types';

export default function DockerExplorer(){
  const scope=useOracleDockerScope();
  const [fleet,setFleet]=useState<DockerFleet>(EMPTY_DOCKER_FLEET);
  const [loaded,setLoaded]=useState(false),[fetching,setFetching]=useState(true),[error,setError]=useState(''),[version,setVersion]=useState(0);
  const [last,setLast]=useState<string|null>(null);
  const [view,setView]=useState<'list'|'live'>('list');
  const [target,setTarget]=useState<DockerManagementTarget|null>(null);
  const refresh=useCallback(()=>setVersion(v=>v+1),[]);
  useEffect(()=>{
    const c=new AbortController();setFetching(true);setError('');
    fetchOracleDocker(scope,c.signal).then(data=>{if(!c.signal.aborted){setFleet(data);setLoaded(true);setLast(new Date().toISOString());}})
      .catch(e=>{if(!c.signal.aborted)setError(getDockerError(e,'Docker inventory unavailable.'));})
      .finally(()=>{if(!c.signal.aborted)setFetching(false);});
    return()=>c.abort();
  },[scope,version]);
  const {activeTab,filters,scopedFleet,filteredFleet,counts,hasActiveFilters,updateFilter,changeTab,resetFilters}=useDockerFilters(fleet,scope.instanceId);
  const status=useMemo(()=>{const states={running:0,stopped:0,paused:0,restarting:0,other:0};for(const c of fleet.containers){const state=getContainerState(c);if(state==='running'||state==='stopped'||state==='paused'||state==='restarting')states[state]++;else states.other++;}return states;},[fleet]);
  const open=(next:DockerManagementTarget)=>setTarget({...next,machineId:scope.instanceId,machineName:scope.instanceName});
  const props={loading:fetching&&!loaded,hideMachineColumn:true,hasActiveFilters,onAction:open};
  const btn='h-7 px-2 text-xs';
  return <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b pb-1.5">
      <div className="flex min-w-0 items-center gap-2"><Container className="size-4 shrink-0 text-sky-500"/><strong className="text-sm">Docker</strong><span className="truncate text-[11px] text-muted-foreground" title={last??''}>{last?'Synced '+new Date(last).toLocaleTimeString():'Live inventory'}</span></div>
      <div className="flex flex-wrap items-center gap-1">
        <Button size="sm" variant="outline" disabled={fetching} className={btn} onClick={refresh}><RefreshCw className={'size-3.5 '+(fetching?'animate-spin':'')}/>Sync</Button>
        <Button size="sm" variant="outline" className={btn} onClick={()=>open({kind:'engine',action:'overview'})}><Gauge className="size-3.5"/>Engine</Button>
        <Button size="sm" variant="outline" className={btn} onClick={()=>open({kind:'engine',action:'usage'})}><HardDrive className="size-3.5"/>Disk</Button>
        <Button size="sm" className={btn} onClick={()=>open({kind:activeTab,action:activeTab==='images'?'pull':'create'})}><Plus className="size-3.5"/>{activeTab==='images'?'Pull image':'Create'}</Button>
      </div>
    </div>
    <Tabs value={activeTab} onValueChange={v=>changeTab(v as DockerResourceType)} className="flex min-h-0 min-w-0 flex-1 flex-col gap-0">
      <div className="flex min-w-0 shrink-0 items-center gap-1 border-b">
        <div className="min-w-0 flex-1 oracle-docker-tabs"><DockerResourceTabs counts={counts} loading={fetching&&!loaded}/></div>
        {activeTab==='containers'&&<div className="flex shrink-0 gap-0.5 rounded border p-0.5">
          <Button size="sm" variant={view==='list'?'secondary':'ghost'} className="h-6 px-2 text-xs" onClick={()=>setView('list')}><List className="size-3.5"/>List</Button>
          <Button size="sm" variant={view==='live'?'secondary':'ghost'} className="h-6 px-2 text-xs" onClick={()=>setView('live')}><Activity className="size-3.5"/>Live</Button>
        </div>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 py-1">
        <div className="min-w-0 flex-1"><DockerFilters activeTab={activeTab} filters={filters} machines={[]} hideMachineFilter hasActiveFilters={hasActiveFilters} onChange={updateFilter} onReset={resetFilters}/></div>
        <span className="shrink-0 text-[11px] text-muted-foreground">{filteredFleet[activeTab].length} / {counts[activeTab]}</span>
        {activeTab==='containers'&&<div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">{Object.entries(status).filter(([k,v])=>v>0||k==='running'||k==='stopped').map(([k,v])=><span key={k} className="whitespace-nowrap capitalize"><span className={'mr-1 inline-block size-1.5 rounded-full '+(k==='running'?'bg-emerald-500':k==='stopped'?'bg-red-500':k==='paused'?'bg-amber-500':k==='restarting'?'bg-blue-500':'bg-muted-foreground')}/>{v} {k}</span>)}</div>}
      </div>
      <div className="h-0.5 shrink-0 overflow-hidden">{fetching&&<div className="h-full w-1/3 animate-pulse bg-primary"/>}</div>
      {error&&<div role="alert" className="flex shrink-0 items-center gap-2 border border-destructive/30 bg-destructive/5 px-2 py-1 text-xs text-destructive"><AlertCircle className="size-4 shrink-0"/><span className="flex-1">{error}{loaded?' · Showing last successful inventory.':''}</span><Button variant="ghost" size="sm" className={btn} onClick={refresh}>Retry</Button></div>}
      <TabsContent value="containers" className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {view==='live'&&activeTab==='containers'?<DockerLiveDashboard containers={scopedFleet.containers} fixedMachineId={scope.instanceId} allowedContainerKeys={filters.searchQuery.trim()||filters.stateFilter!=='ALL'?filteredFleet.containers.map(c=>c.machineId+':'+c.containerId):undefined} onAction={open}/>:<DockerContainersTable containers={filteredFleet.containers} {...props}/>}
      </TabsContent>
      <TabsContent value="images" className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"><DockerImagesTable images={filteredFleet.images} {...props}/></TabsContent>
      <TabsContent value="networks" className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"><DockerNetworksTable networks={filteredFleet.networks} {...props}/></TabsContent>
      <TabsContent value="volumes" className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"><DockerVolumesTable volumes={filteredFleet.volumes} {...props}/></TabsContent>
    </Tabs>
    {target&&(target.kind!=='engine'&&['workspace','stats','files'].includes(target.action)?<DockerResourceWorkspace key={target.resourceId+':'+target.action+':'+(target.initialPath??'')} target={target} fleet={fleet} onAction={open} onClose={()=>setTarget(null)}/>:target.kind==='containers'&&['logs','terminal'].includes(target.action)?<DockerContainerConsole key={target.resourceId+':'+target.action} target={target} onClose={()=>setTarget(null)}/>:<DockerManagementDialog key={target.resourceId+':'+target.action} target={target} fleet={fleet} onClose={()=>setTarget(null)} onChanged={refresh}/>)}
  </div>;
}
