import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useGetRenderResourceQuery, useGetRenderOptionsQuery, useGetRenderOperationsQuery, useGetRenderSyncRunsQuery } from '../common/api';
import type { RenderResource, ResourceScope, Kind } from '../common/types';
import { date, displayLabel, kinds, parseDetail, routeFor } from '../common/types';
import { Loading, Failure, Status, Stat, CopyText, DashboardLink, SyncButton, RunsTable, DetailRow, LabelIcon, ResourceIcon, tabListClass, tabClass } from '../components/shared';
import { ResourceInventory } from '../components/ResourceInventory';
import ResourceActions, { AliasButton } from '../components/ResourceActions';
import OperationPanel, { StructuredData } from '../components/OperationPanel';
import WebhookReceiver from '../components/WebhookReceiver';
import MembersPanel from '../components/MembersPanel';
import EnvironmentManager, { EnvironmentLinks } from '../components/EnvironmentManager';
import { ExternalLink } from 'lucide-react';
export default function ResourceDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data, isLoading, error, refetch } = useGetRenderResourceQuery(id, { skip: !id });
  if (isLoading) return <Loading />;
  if (error || !data) return <Failure error={error || new Error('Resource not found')} retry={() => void refetch()} />;
  if (data.kind === 'DISK') return <Failure error={new Error('Persistent disk management has been removed. Existing disks are unchanged.')} />;
  return <DetailsContent key={id} resource={data} />;
}
function DetailsContent({ resource: r }: { resource: RenderResource }) {
  const { data: options = [] } = useGetRenderOptionsQuery();
  const { data: ops = [], error: opsError } = useGetRenderOperationsQuery(r.id);
  const { data: runs = [] } = useGetRenderSyncRunsQuery(r.id);
  const [params] = useSearchParams(); const [tab, setTab] = useState(params.get('tab') || 'Overview');
  const data = useMemo(() => parseDetail(r), [r.detail, r]);
  const scope: ResourceScope = { accountId: r.accountId, ownerId: r.ownerId, ...(r.kind === 'PROJECT' ? { projectId: r.remoteId } : r.kind === 'ENVIRONMENT' ? { projectId: r.projectId || undefined, environmentId: r.remoteId } : {}) };
  const hierarchy = ['WORKSPACE', 'PROJECT', 'ENVIRONMENT'].includes(r.kind);
  const canCreate = r.kind === 'PROJECT' || r.kind === 'ENVIRONMENT';
  const envManagement = r.kind === 'SERVICE' || r.kind === 'ENV_GROUP';
  const aliasable = ['SERVICE', 'POSTGRES', 'KEY_VALUE', 'WORKFLOW'].includes(r.kind);
  const groups = Array.from(new Set(ops.filter(o => o.group !== 'Environment').map(o => o.group)));
  const resourceTabs: { label: string; kinds: Kind[]; create: Kind[] }[] = [];
  if (r.kind === 'WORKSPACE') resourceTabs.push({ label: 'Projects', kinds: ['PROJECT'], create: ['PROJECT'] });
  if (r.kind === 'PROJECT') resourceTabs.push({ label: 'Environments', kinds: ['ENVIRONMENT'], create: ['ENVIRONMENT'] });
  if (hierarchy) resourceTabs.push({ label: 'Services', kinds: ['SERVICE', 'WORKFLOW'], create: canCreate ? ['SERVICE', 'WORKFLOW'] : [] }, { label: 'Databases', kinds: ['POSTGRES', 'KEY_VALUE'], create: canCreate ? ['POSTGRES', 'KEY_VALUE'] : [] }, { label: 'Environment groups', kinds: ['ENV_GROUP'], create: ['ENV_GROUP'] });
  if (r.kind === 'WORKSPACE') resourceTabs.push({ label: 'Registry credentials', kinds: ['REGISTRY'], create: ['REGISTRY'] }, { label: 'Webhooks', kinds: ['WEBHOOK'], create: ['WEBHOOK'] }, { label: 'Blueprints', kinds: ['BLUEPRINT'], create: [] });
  const details = options.filter(x => x.ownerId === r.ownerId && (r.kind === 'WORKSPACE' || r.kind === 'PROJECT' && x.projectId === r.remoteId || r.kind === 'ENVIRONMENT' && x.environmentId === r.remoteId));
  const ws = options.find(x => x.kind === 'WORKSPACE' && x.ownerId === r.ownerId);
  const pj = options.find(x => x.kind === 'PROJECT' && x.ownerId === r.ownerId && x.remoteId === r.projectId);
  const ev = options.find(x => x.kind === 'ENVIRONMENT' && x.ownerId === r.ownerId && x.remoteId === r.environmentId);
  const breadcrumb = <span className="flex flex-wrap gap-1"><Link to="/render/accounts">Render</Link> / <Link to={'/render/accounts/' + r.accountId}>Account</Link>{ws && ws.id !== r.id && <> / <Link to={routeFor(ws)}>{ws.name}</Link></>}{pj && pj.id !== r.id && <> / <Link to={routeFor(pj)}>{pj.name}</Link></>}{ev && ev.id !== r.id && <> / <Link to={routeFor(ev)}>{ev.name}</Link></>} / {r.name}</span>;
  const tabs = ['Overview', ...resourceTabs.map(t => t.label), ...(envManagement ? ['Environment variables', 'Secret files', r.kind === 'ENV_GROUP' ? 'Linked services' : 'Linked groups'] : []), ...groups, ...(r.kind === 'WORKSPACE' ? ['Webhook receiver'] : []), 'Sync history'];
  const active = tabs.includes(tab) ? tab : 'Overview';
  return <div className="space-y-3"><AppPageHeader title={r.aliasName || r.name} breadcrumb={breadcrumb} icon={<ResourceIcon kind={r.kind} />} badge={<Status value={r.status} />} subtitle={[r.aliasName ? r.name : null, kinds[r.kind], r.runtime, r.region, r.plan].filter(Boolean).join(' · ')} actions={<div className="flex flex-wrap gap-2">{typeof data.url === 'string' && <DashboardLink url={data.url} label="Open application" />}<DashboardLink url={typeof data.dashboardUrl === 'string' ? data.dashboardUrl : undefined} /><SyncButton scope="RESOURCE" id={r.id} label={hierarchy ? 'Sync All' : 'Sync'} /><ResourceActions resource={r} /></div>} />
    {hierarchy ? <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-2">{[['Projects', 'PROJECT'], ['Environments', 'ENVIRONMENT'], ['Services', 'SERVICE,WORKFLOW'], ['Databases', 'POSTGRES,KEY_VALUE'], ['Environment groups', 'ENV_GROUP']].filter(([label]) => r.kind === 'WORKSPACE' || label !== 'Projects').map(([label, k]) => <Stat label={label} key={k} value={details.filter(x => x.id !== r.id && k.split(',').includes(x.kind)).length} />)}</div> : <div className="grid grid-cols-2 xl:grid-cols-4 gap-2"><Stat label="Provider status" value={<Status value={r.status} />} /><Stat label="Sync status" value={<Status value={r.syncStatus} />} /><Stat label="Region" value={r.region || '—'} /><Stat label="Plan" value={r.plan || '—'} /></div>}
    <Tabs value={active} onValueChange={setTab}><div className="border-border shrink-0 overflow-x-auto border-b"><TabsList className={tabListClass}>{tabs.filter((x, i, all) => all.indexOf(x) === i).map(t => <TabsTrigger key={t} value={t} className={tabClass}><LabelIcon label={t} />{t}</TabsTrigger>)}</TabsList></div>
      <TabsContent value="Overview" className="space-y-3"><div className="grid xl:grid-cols-2 gap-3"><div className="border rounded-md bg-card"><DetailRow label="Resource name">{r.name}</DetailRow>{aliasable && <DetailRow label="Local alias"><div className="flex items-center gap-2">{r.aliasName || '—'} <AliasButton resource={r} compact /></div></DetailRow>}<DetailRow label="Resource ID"><CopyText value={r.remoteId} /></DetailRow><DetailRow label="Local ID"><CopyText value={r.id} /></DetailRow><DetailRow label="Workspace ID"><CopyText value={r.ownerId} /></DetailRow><DetailRow label="Provider status"><Status value={r.status} /></DetailRow><DetailRow label="Synchronization"><Status value={r.syncStatus} /></DetailRow><DetailRow label="Last synchronized">{date(r.syncedAt)}</DetailRow></div><div className="border rounded-md bg-card">{Object.entries(data).filter(([key]) => !['id', 'name', 'ownerId', 'status', 'type', 'diskSizeGB', 'sizeGB', 'mountPath', 'diskAutoscalingEnabled'].includes(key)).map(([key, val]) => <DetailRow key={key} label={displayLabel(key)}>{typeof val === 'object' ? <StructuredData value={val} /> : typeof val === 'string' &&
    /^https?:\/\//i.test(val)
    ? (
        <a
            href={val}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 break-all
                       text-blue-600 hover:underline dark:text-blue-400"
        >
            {val}
            <ExternalLink className="size-3.5 shrink-0"/>
        </a>
    )
    : typeof val === 'string' && val.length > 30
        ? <CopyText value={val}/>
        : String(val) }</DetailRow>)}</div></div>
        {!hierarchy && <div className="flex gap-2 flex-wrap">{['Lifecycle', 'Deployments', 'Logs', 'Metrics', 'Connection', 'Environment variables'].filter(g => tabs.includes(g)).map(g => <Button key={g} size="sm" variant="outline" onClick={() => setTab(g)}><LabelIcon label={g} />{g}</Button>)}</div>}{opsError && <Failure error={opsError} />}</TabsContent>
      {resourceTabs.map(t => <TabsContent value={t.label} key={t.label}>{active === t.label && <ResourceInventory resourceKinds={t.kinds} scope={scope} createKinds={t.create} parent={r} syncTarget={r.id} />}</TabsContent>)}
      {envManagement && <><TabsContent value="Environment variables">{active === 'Environment variables' && <EnvironmentManager resource={r} />}</TabsContent><TabsContent value="Secret files">{active === 'Secret files' && <EnvironmentManager resource={r} category="secret-files" />}</TabsContent><TabsContent value={r.kind === 'ENV_GROUP' ? 'Linked services' : 'Linked groups'}>{active === (r.kind === 'ENV_GROUP' ? 'Linked services' : 'Linked groups') && <EnvironmentLinks resource={r} />}</TabsContent></>}
      {groups.map(g => <TabsContent value={g} key={g}>{active === g && (g === 'Members' && r.kind === 'WORKSPACE' ? <MembersPanel resource={r} /> : <OperationPanel resource={r} operations={ops} group={g} />)}</TabsContent>)}
      {r.kind === 'WORKSPACE' && <TabsContent value="Webhook receiver">{active === 'Webhook receiver' && <WebhookReceiver ownerId={r.ownerId} />}</TabsContent>}
      <TabsContent value="Sync history"><RunsTable runs={runs} targetId={r.id} /></TabsContent>
    </Tabs>
  </div>;
}
