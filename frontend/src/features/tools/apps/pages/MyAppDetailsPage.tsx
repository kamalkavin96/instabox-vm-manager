import { useState,type ReactNode } from 'react';
import { Activity, AppWindow, ArrowLeft, BookOpen, Cloud, Code2, ExternalLink, Info as InfoIcon, Link2, Pencil, RefreshCw } from 'lucide-react';
import { Link,useNavigate,useParams,useSearchParams } from 'react-router-dom';
import { skipToken } from '@reduxjs/toolkit/query';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Tabs,TabsContent,TabsList,TabsTrigger } from '@/components/ui/tabs';
import { navigationGroups } from '@/components/layout/sidebar/sidebar.config';
import { errorMessage,useGetToolAppQuery } from '../api/toolsAppsApi';
import type { ToolApp } from '../api/types';
import AppEditor from '../components/AppEditor';
import { AppMenu,DeleteAppDialog,PinAction } from '../components/AppActions';
import AppMonitoring from '../components/AppMonitoring';
import { AppIcon,EmptyState,ExternalButton,HealthBadge,Panel,ProviderLabel,UrlLine,detailsPath } from '../components/AppShared';
import { dateLabel,latency } from '../components/appPresentation';

function Detail({label,value}:{label:string;value:ReactNode}){
  return <div className="grid min-w-0 grid-cols-[minmax(100px,0.8fr)_minmax(0,1.5fr)] items-start border-b last:border-0 py-2 gap-3 text-sm"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="min-w-0 break-words text-xs font-medium">{value||'—'}</dd></div>;
}
function Overview({app}:{app:ToolApp}){
  const group=navigationGroups.find(g=>g.id===app.providerId&&g.kind!=='workspace');
  const providerPath=group?.items[0]?.path;
  return <div className="grid gap-4 lg:grid-cols-2">
    <Panel title="Application overview">
      <dl><Detail label="Application name" value={app.name}/><Detail label="URL" value={<UrlLine url={app.url}/>}/><Detail label="Category" value={app.category}/><Detail label="Environment" value={app.environment}/><Detail label="Tags" value={app.tags.length?<div className="flex flex-wrap gap-1">{app.tags.map(t=><span key={t} className="rounded border bg-muted/40 px-2 py-1 text-[11px]">{t}</span>)}</div>:null}/><Detail label="Added" value={dateLabel(app.createdAt)}/><Detail label="Last updated" value={dateLabel(app.updatedAt)}/></dl>
      {app.description&&<div className="mt-3"><h3 className="mb-1 text-xs font-medium text-muted-foreground">Description</h3><p className="whitespace-pre-wrap break-words rounded-md border bg-muted/20 px-3 py-2 text-sm">{app.description}</p></div>}
    </Panel>
    <div className="space-y-4">
      <Panel title="Hosting information" action={providerPath&&<Button size="sm" variant="ghost" asChild><Link to={providerPath}><Cloud size={14}/>Provider inventory</Link></Button>}><dl><Detail label="Provider" value={<ProviderLabel id={app.providerId}/>}/><Detail label="Account / organization" value={app.hostingAccount}/><Detail label="Resource / VM / service" value={app.hostingResource}/><Detail label="Region" value={app.region}/></dl></Panel>
      <Panel title="Latest health check" action={<Button asChild size="sm" variant="outline"><Link to={detailsPath(app.id)+'?tab=monitoring'}><Activity size={14}/>Monitoring</Link></Button>}><dl><Detail label="Health status" value={<HealthBadge status={app.status} running={app.probeRunning} stale={app.stale}/>}/><Detail label="Response time" value={latency(app.lastLatencyMs)}/><Detail label="HTTP status" value={app.lastHttpStatus??'—'}/><Detail label="Last checked" value={dateLabel(app.lastCheckedAt)}/><Detail label="Result" value={app.lastCheckMessage}/></dl></Panel>
    </div>
  </div>;
}
function QuickLinks({app}:{app:ToolApp}){
  const links=[{label:'Open application',url:app.url,icon:AppWindow},{label:'Documentation',url:app.docsUrl,icon:BookOpen},{label:'Source repository',url:app.repositoryUrl,icon:Code2},{label:'Monitoring dashboard',url:app.monitoringUrl,icon:Activity},{label:'Health endpoint',url:app.healthUrl,icon:Link2}];
  return <Panel title="Quick links" subtitle="Open or copy your application and operational references."><div className="grid gap-3 md:grid-cols-2">{links.map(l=><div key={l.label} className="flex min-w-0 items-start gap-3 rounded-lg border p-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted"><l.icon size={18}/></span><div className="min-w-0 flex-1"><div className="font-medium text-sm">{l.label}</div><div className="mt-1 text-xs"><UrlLine url={l.url}/></div></div><ExternalButton url={l.url} compact label={l.label}/></div>)}</div></Panel>;
}
export default function MyAppDetailsPage(){
  const {appId}=useParams<{appId:string}>();
  const navigate=useNavigate();
  const [params,setParams]=useSearchParams();
  const tab=['overview','monitoring','links'].includes(params.get('tab')??'')?params.get('tab')!:'overview';
  const q=useGetToolAppQuery(appId??skipToken,{pollingInterval:5000,refetchOnMountOrArgChange:true});
  const [editing,setEditing]=useState<ToolApp|null>(null);
  const [deleting,setDeleting]=useState<ToolApp|null>(null);
  const app=q.currentData;
  const back=<Button variant="ghost" size="sm" asChild><Link to="/tools/apps"><ArrowLeft size={15}/>My Apps</Link></Button>;
  if(q.isError&&!app)return <><AppPageHeader title="App details" breadcrumb="Tools / My Apps" actions={back}/><EmptyState title="App unavailable" description={errorMessage(q.error)} action={<Button size="sm" onClick={()=>void q.refetch()}>Retry</Button>}/></>;
  if(!app)return <><AppPageHeader title="App details" breadcrumb="Tools / My Apps" actions={back}/><div role="status" className="py-12 text-center text-sm text-muted-foreground">Loading application…</div></>;
  return <div className="space-y-4 min-w-0">
    <AppPageHeader title={app.name} subtitle={app.category||'Self-hosted application'} icon={<AppIcon app={app} size="large"/>} breadcrumb={<Link to="/tools/apps" className="hover:underline">Tools / My Apps</Link>} badge={<HealthBadge status={app.status} stale={app.stale} running={app.probeRunning}/>} metadata={<><ProviderLabel id={app.providerId}/>{app.environment&&<span>{app.environment}</span>}{app.pinned&&<span className="text-amber-600 dark:text-amber-400">Pinned</span>}</>} actions={<>{back}<PinAction app={app}/><Button size="sm" variant="outline" onClick={()=>void q.refetch()} disabled={q.isFetching} aria-label="Refresh app"><RefreshCw size={15} className={q.isFetching?'animate-spin':''}/></Button><Button size="sm" variant="outline" onClick={()=>setEditing(app)}><Pencil size={15}/>Edit</Button><ExternalButton url={app.url} label="Open app"/><AppMenu app={app} onEdit={()=>setEditing(app)} onDelete={()=>setDeleting(app)}/></>}/>
    {q.isError&&<p role="alert" className="text-xs text-destructive">Could not refresh the app. Showing the last loaded information.</p>}
    <Tabs value={tab} onValueChange={v=>{const next=new URLSearchParams(params);if(v==='overview')next.delete('tab');else next.set('tab',v);setParams(next,{replace:true});}} className="min-w-0">
      <TabsList className="w-fit max-w-full"><TabsTrigger value="overview"><InfoIcon size={15}/>Overview</TabsTrigger><TabsTrigger value="monitoring"><Activity size={15}/>Monitoring</TabsTrigger><TabsTrigger value="links"><ExternalLink size={15}/>Quick links</TabsTrigger></TabsList>
      <TabsContent value="overview" className="mt-3"><Overview app={app}/></TabsContent>
      <TabsContent value="monitoring" className="mt-3">{tab==='monitoring'&&<AppMonitoring key={app.id} app={app} onCheck={()=>void q.refetch()}/>}</TabsContent>
      <TabsContent value="links" className="mt-3"><QuickLinks app={app}/></TabsContent>
    </Tabs>
    {editing&&<AppEditor app={editing} onClose={()=>setEditing(null)} onSaved={()=>void q.refetch()}/>}
    {deleting&&<DeleteAppDialog app={deleting} onClose={()=>setDeleting(null)} onDeleted={()=>navigate('/tools/apps')}/>}
  </div>;
}
