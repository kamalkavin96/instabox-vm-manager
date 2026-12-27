import { useEffect,useState } from 'react';
import { Activity, AlertCircle, Clock, ExternalLink, Gauge, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ToolApp,Check } from '../api/types';
import { errorMessage,useGetToolAppHistoryQuery } from '../api/toolsAppsApi';
import { CheckButton } from './AppActions';
import { EmptyState,ExternalButton,HealthBadge,Info,Panel,UrlLine } from './AppShared';
import { dateLabel,latency,safeUrl } from './appPresentation';

const colors:Record<Check['status'],string>={UP:'bg-emerald-500',DOWN:'bg-red-500',DEGRADED:'bg-amber-500'};
function Metric({label,value,sub,icon:Icon}:{label:string;value:string;sub:string;icon:typeof Activity}){
  return <div className="rounded-lg border bg-card p-3"><div className="flex justify-between gap-2 text-xs text-muted-foreground">{label}<Icon size={15}/></div><div className="font-semibold tabular-nums text-2xl mt-1">{value}</div><div className="text-[11px] text-muted-foreground mt-1">{sub}</div></div>;
}
function CheckChart({checks}:{checks:Check[]}){
  const ordered=[...checks].reverse();const max=Math.max(1,...ordered.map(c=>c.latencyMs));
  return <div className="space-y-2">
    <div className="flex justify-between items-center text-xs text-muted-foreground"><span>Response latency · {checks.length} displayed checks</span><span>Max {latency(max)}</span></div>
    <div className="h-32 flex gap-[2px] items-end rounded-md border bg-muted/15 p-2" role="img" aria-label="Response latency bars by check, colored by result">
      {ordered.map(c=><div key={c.id} className={'flex-1 min-w-0 rounded-t-sm '+colors[c.status]} style={{height:Math.max(3,c.latencyMs/max*100)+'%'}} title={dateLabel(c.checkedAt)+' · '+c.status+' · '+latency(c.latencyMs)}/>)}
    </div>
    <div className="flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground"><span>{dateLabel(ordered[0]?.checkedAt)}</span><span>{dateLabel(ordered[ordered.length-1]?.checkedAt)}</span></div>
    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">{Object.entries(colors).map(([s,c])=><span key={s} className="inline-flex gap-1 items-center"><span className={'size-2 rounded-full '+c}/>{s==='UP'?'Success':s==='DOWN'?'Failed':'Restricted / redirect'}</span>)}</div>
  </div>;
}
function ExternalMonitor({app}:{app:ToolApp}){
  const [enabled,setEnabled]=useState(false);
  const [key,setKey]=useState(0);
  const href=safeUrl(app.monitoringUrl);
  const sameOrigin=!!href&&new URL(href).origin===window.location.origin;
  const mixed=!!href&&window.location.protocol==='https:'&&new URL(href).protocol==='http:';
  useEffect(()=>setEnabled(false),[href]);
  return <Panel title="External monitoring dashboard" subtitle="Use your existing Uptime Kuma, Grafana or status page." action={<div className="flex gap-2">{href&&<ExternalButton url={href} label="Open externally"/>}{enabled&&<Button size="sm" variant="outline" onClick={()=>setKey(k=>k+1)}><RefreshCw size={14}/>Reload frame</Button>}</div>}>
    {!href?<EmptyState title="No external monitoring URL" description="Edit this app and configure its monitoring dashboard URL."/>:<div className="space-y-3"><UrlLine url={app.monitoringUrl}/>{sameOrigin||mixed?<Info>{sameOrigin?'Same-origin dashboards must be opened externally.':'An HTTPS page cannot embed an insecure HTTP dashboard.'}</Info>:enabled?<><Info>The external site controls embedding and login. If it refuses the frame or requires cookies unavailable in a sandbox, open it externally.</Info><iframe key={key+href} src={href} title={app.name+' monitoring dashboard'} sandbox="allow-scripts allow-forms allow-popups" referrerPolicy="no-referrer" className="block w-full rounded-md border h-[calc(100dvh-240px)] min-h-[420px] bg-background"/><Button variant="ghost" size="sm" onClick={()=>setEnabled(false)}>Close embedded view</Button></>:<Button variant="outline" size="sm" onClick={()=>setEnabled(true)}><ExternalLink size={14}/>Load embedded dashboard</Button>}</div>}
  </Panel>;
}
export default function AppMonitoring({app,onCheck}:{app:ToolApp;onCheck:()=>void}){
  const [hours,setHours]=useState(24);
  const [page,setPage]=useState(0);
  const q=useGetToolAppHistoryQuery({id:app.id,hours,page,size:50},{pollingInterval:app.probeRunning?4000:20000,refetchOnMountOrArgChange:true});
  const history=q.currentData;
  const entries=history?.checks.content??[];
  const total=history?.checks.totalElements??0;
  const pages=Math.max(1,history?.checks.totalPages??1);
  useEffect(()=>{if(history&&page>=pages)setPage(pages-1);},[history,page,pages]);
  return <div className="space-y-4">
    <Panel title="HTTP health monitor" subtitle="Scheduled checks run from your Cloud Manager backend." action={<div className="flex flex-wrap gap-2"><HealthBadge status={app.status} stale={app.stale} running={app.probeRunning}/><CheckButton app={app} onAccepted={()=>{onCheck();void q.refetch();}}/></div>}>
      <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0"><p className="text-xs text-muted-foreground">Health URL</p><UrlLine url={app.healthUrl}/></div>
        <div><p className="text-xs text-muted-foreground">Schedule</p><p>{app.monitorEnabled?'Every '+app.checkIntervalSeconds/60+' min':'Disabled'}</p></div>
        <div><p className="text-xs text-muted-foreground">Last check</p><p>{dateLabel(app.lastCheckedAt)}</p></div>
        <div><p className="text-xs text-muted-foreground">Next check</p><p>{dateLabel(app.nextCheckAt)}</p></div>
      </div>
      {app.lastCheckMessage&&<div className="mt-3 text-xs text-muted-foreground">{app.lastHttpStatus?'HTTP '+app.lastHttpStatus+' · ':''}{app.lastCheckMessage} · {latency(app.lastLatencyMs)}</div>}
      {!app.monitorEnabled?<div className="mt-3"><Info>Edit the app to enable automatic health checks. No remote network check is performed while disabled.</Info></div>:!app.probeAllowed?<div className="mt-3"><Info>This health URL is not approved by the backend. Set <code>TOOLS_HEALTH_ALLOWED_URLS</code> to the exact health URL and restart the backend. The app and external monitoring link remain usable.</Info></div>:app.stale?<div className="mt-3"><Info>The last check is older than expected. Verify that the backend scheduler is running and refresh the check.</Info></div>:null}
    </Panel>
    <div className="flex flex-wrap items-center gap-2"><span className="flex-1 text-sm font-medium">Check history</span><select value={hours} aria-label="History window" onChange={e=>{setHours(Number(e.target.value));setPage(0);}} className="h-9 rounded-md border border-input bg-background px-2 text-sm"><option value={24}>Last 24 hours</option><option value={168}>Last 7 days</option><option value={336}>Last 14 days</option></select><Button size="sm" variant="outline" onClick={()=>void q.refetch()} disabled={q.isFetching}><RefreshCw size={14} className={q.isFetching?'animate-spin':''}/>Refresh checks</Button></div>
    {q.isError?<EmptyState title="Unable to load check history" description={errorMessage(q.error)} action={<Button size="sm" onClick={()=>void q.refetch()}>Retry</Button>}/>:<>
      <div className="grid gap-2 grid-cols-2 lg:grid-cols-4">
        <Metric label="Successful samples" value={history?.checkSuccessPct==null?'—':history.checkSuccessPct.toFixed(1)+'%'} sub={history?history.up+' of '+history.samples+' checks':'No checks yet'} icon={ShieldCheck}/>
        <Metric label="Average latency" value={latency(history?.averageLatencyMs)} sub="Time to HTTP response headers" icon={Gauge}/>
        <Metric label="Maximum latency" value={latency(history?.maxLatencyMs)} sub="In the selected period" icon={Clock}/>
        <Metric label="Failed checks" value={history?String(history.down):'—'} sub={history?history.degraded+' restricted / redirected':'No checks yet'} icon={AlertCircle}/>
      </div>
      <Panel title="Response history" subtitle="Sample-based success, not time-weighted uptime. History is retained for 14 days.">
        {entries.length?<><CheckChart checks={entries}/><div className="max-h-72 overflow-auto rounded-lg border mt-4"><table className="w-full text-xs"><thead className="sticky top-0 bg-muted text-muted-foreground"><tr>{['Checked at','Result','HTTP','Latency','Message'].map(x=><th key={x} className="px-3 py-2 text-left whitespace-nowrap font-medium">{x}</th>)}</tr></thead><tbody>{entries.map(c=><tr key={c.id} className="border-t"><td className="px-3 py-2 whitespace-nowrap">{dateLabel(c.checkedAt)}</td><td className="px-3 py-2"><HealthBadge status={c.status}/></td><td className="px-3 py-2 tabular-nums">{c.httpStatus??'—'}</td><td className="px-3 py-2 whitespace-nowrap tabular-nums">{latency(c.latencyMs)}</td><td className="px-3 py-2 text-muted-foreground">{c.message}</td></tr>)}</tbody></table></div></>:<EmptyState title={q.isFetching?'Loading check history…':'No observations in this period'} description="Once an approved check completes, its actual result and response latency will appear here."/>}
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{entries.length} of {total} checks</span><div className="flex items-center gap-2"><Button size="sm" variant="outline" disabled={page===0||q.isFetching} onClick={()=>setPage(p=>p-1)}>Previous</Button><span>{page+1}/{pages}</span><Button size="sm" variant="outline" disabled={page+1>=pages||q.isFetching} onClick={()=>setPage(p=>p+1)}>Next</Button></div></div>
      </Panel>
    </>}
    <ExternalMonitor app={app}/>
  </div>;
}
