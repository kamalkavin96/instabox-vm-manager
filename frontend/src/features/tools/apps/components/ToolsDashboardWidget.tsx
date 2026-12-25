import { AppWindow, ArrowRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useGetToolAppsQuery,useGetToolAppsSummaryQuery } from '../api/toolsAppsApi';
import { AppIcon,AppLink,ExternalButton,HealthBadge,Panel,ProviderLabel,ShortUrl,detailsPath } from './AppShared';

/** Independent local workspace widget; never participates in provider resource totals. */
export default function ToolsDashboardWidget(){
  const summary=useGetToolAppsSummaryQuery(undefined,{pollingInterval:30000});
  const pinned=useGetToolAppsQuery({pinned:true,page:0,size:6,sort:'name'},{pollingInterval:30000});
  const apps=pinned.currentData?.content??[];
  const s=summary.data;
  return <Panel title="My Apps" subtitle={s?s.total+' apps · '+s.pinned+' pinned · '+s.up+' healthy checks · '+s.down+' failed checks':'Self-hosted app shortcuts and health'} action={<Button size="sm" variant="outline" asChild><Link to="/tools/apps"><AppWindow size={14}/>Open My Apps<ArrowRight size={14}/></Link></Button>}>
    {pinned.isError?<p className="text-xs text-muted-foreground">App catalog unavailable. Open My Apps to retry.</p>:apps.length?<div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{apps.map(app=><div key={app.id} className="min-w-0 flex items-center gap-2 rounded-lg border p-2"><AppIcon app={app}/><div className="min-w-0 flex-1"><AppLink app={app} className="block truncate text-sm"/><ShortUrl url={app.url}/><ProviderLabel id={app.providerId}/></div><div className="flex items-end flex-col gap-1"><Link title="View monitoring" to={detailsPath(app.id)+'?tab=monitoring'}><HealthBadge status={app.status} stale={app.stale} running={app.probeRunning}/></Link><ExternalButton url={app.url} compact label={'Open '+app.name}/></div></div>)}</div>:<p className="flex items-center gap-2 text-xs text-muted-foreground"><Star size={15}/>{pinned.isFetching?'Loading pinned apps…':'Pin your frequently used apps in My Apps to keep them here.'}</p>}
  </Panel>;
}
