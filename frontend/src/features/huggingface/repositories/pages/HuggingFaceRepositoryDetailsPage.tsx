import HfJsonViewer from '../../shared/HfJsonViewer';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw, LayoutDashboard, FolderGit2, FileJson, Box, Database } from 'lucide-react';
import { toast } from 'sonner';
import ResourceDetailHeader from '../../shared/ResourceDetailHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { CompactStats, Visibility } from '../../shared/InventoryTable';
import ResourceActions from '../../shared/ResourceActions';
import WorkspaceTabs from '../../shared/WorkspaceTabs';
import { detailsPath, errorMessage, useGetHfRepositoryQuery, type Resource } from '../../shared/hubManagementApi';

export { default as RepositoryFiles } from '../components/RepositoryWorkspace';
import RepositoryFiles from '../components/RepositoryWorkspace';
function RepositoryDetails({ resource }: { resource: Resource }) {
  const navigate = useNavigate();
  const q = useGetHfRepositoryQuery(resource, { refetchOnMountOrArgChange: true });
  const repo = q.currentData;
  const [tab, setTab] = useState('overview');
  const [syncing, setSyncing] = useState(false);
  const syncRepository = async () => {
    if (syncing || q.isFetching) return;
    setSyncing(true);
    try {
      await q.refetch().unwrap();
      toast.success(`${resource.kind === 'models' ? 'Model' : 'Dataset'} synchronized`);
    } catch (err) { toast.error(errorMessage(err)); }
    finally { setSyncing(false); }
  };
  const back = `/huggingface/${resource.kind}`;
  return <div className="w-full min-w-0 space-y-4">
    <ResourceDetailHeader
      title={resource.name}
      subtitle={resource.owner + '/' + resource.name}
      icon={resource.kind === 'models' ? <Box className="size-5" /> : <Database className="size-5" />}
      badges={<>
        <Badge variant="secondary">{resource.kind === 'models' ? 'Model' : 'Dataset'}</Badge>
        {repo && <Badge variant="outline"><Visibility value={repo.private} /></Badge>}
        {repo?.pipeline_tag && <Badge variant="outline" className="max-w-full whitespace-normal [overflow-wrap:anywhere]">{repo.pipeline_tag}</Badge>}
        {(repo?.gated === true || repo?.gated === 'auto' || repo?.gated === 'manual') && <Badge variant="outline">Gated</Badge>}
      </>}
      syncedAt={repo ? q.fulfilledTimeStamp : null}
      syncHint="Last successful live metadata retrieval from Hugging Face"
      actions={<>
        <Button asChild variant="outline"><Link to={back}><ArrowLeft className="size-4"/> {resource.kind === 'models' ? 'Models' : 'Datasets'}</Link></Button>
        <Button variant="outline" disabled={q.isFetching || syncing} onClick={() => void q.refetch()}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`} /> Refresh</Button>
        <Button disabled={q.isFetching || syncing} onClick={() => void syncRepository()}><RefreshCw className={`size-4 ${syncing ? 'animate-spin' : ''}`} />{syncing ? 'Syncing…' : 'Sync'}</Button>
        {repo && <ResourceActions mode="detail" disabled={syncing || q.isFetching || q.isError} resource={resource} privateValue={repo.private} onDeleted={() => navigate(back)} onRenamed={name => navigate(detailsPath({ ...resource, name }), { replace: true })} />}
      </>}
    />
    {q.isLoading && <p className="text-sm text-muted-foreground">Loading repository...</p>}
    {q.isError && <div role="alert" className="rounded border p-4 text-destructive text-sm">Could not retrieve repository. Check whether it exists and whether this account has access.</div>}
    {repo && !q.isError && <><CompactStats items={[{ label: 'Downloads', value: repo.downloads?.toLocaleString() ?? '—' }, { label: 'Likes', value: repo.likes?.toLocaleString() ?? '—' }]} />
      <Tabs value={tab} onValueChange={setTab} className="w-full min-w-0 space-y-4"><WorkspaceTabs tabs={[
        { value: 'overview', label: 'Overview', icon: LayoutDashboard },
        { value: 'files', label: 'Files & revisions', icon: FolderGit2 },
        { value: 'metadata', label: 'Metadata', icon: FileJson },
      ]} />
        <TabsContent value="overview"><div className="border rounded-md p-4"><dl className="grid gap-3 sm:grid-cols-2 text-sm">{[['Repository', resource.owner+'/'+resource.name], ['Task', repo.pipeline_tag], ['Gated', String(repo.gated ?? 'Unknown')], ['Created', repo.createdAt], ['Last modified', repo.lastModified], ['Commit', repo.sha], ['Tags', repo.tags?.join(', ')]].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-muted-foreground text-xs">{label}</dt><dd className="break-all">{value || '—'}</dd></div>)}</dl></div></TabsContent>
        <TabsContent value="files">{tab === 'files' && <RepositoryFiles resource={resource} />}</TabsContent>
        <TabsContent value="metadata"><HfJsonViewer title="Repository metadata" data={repo}/></TabsContent>
      </Tabs></>}
  </div>;
}
export default function HuggingFaceRepositoryDetailsPage({ kind }: { kind: 'models' | 'datasets' }) {
  const { accountId, owner, name } = useParams<{accountId:string;owner:string;name:string}>();
  if (!accountId || !owner || !name) return <p>Invalid repository route.</p>;
  return <RepositoryDetails key={kind + accountId + owner + name} resource={{ kind, accountId, owner, name }} />;
}
