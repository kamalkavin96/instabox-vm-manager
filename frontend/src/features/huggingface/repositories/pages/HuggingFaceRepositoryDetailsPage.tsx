import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, RefreshCw, Trash2, Loader2, LayoutDashboard, FolderGit2, FileJson, GitBranch, FilePlus, Box, Database } from 'lucide-react';
import { toast } from 'sonner';
import ResourceDetailHeader from '../../shared/ResourceDetailHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import InventoryTable, { CompactStats, SearchField, Visibility, type Column } from '../../shared/InventoryTable';
import ResourceActions, { reportReceipt } from '../../shared/ResourceActions';
import WorkspaceTabs from '../../shared/WorkspaceTabs';
import { detailsPath, hubLink, errorMessage, useGetHfRepositoryQuery, useGetHfRefsQuery, useGetHfFilesQuery, useRemoveHfFileMutation, useCreateHfBranchMutation, useDeleteHfBranchMutation, usePutHfTextFileMutation, type Resource, type HubFile } from '../../shared/hubManagementApi';
import { formatBytes } from '../../buckets/utils/bucket.utils';
import { useAvailablePanelHeight } from '../../shared/useAvailablePanelHeight';

export function RepositoryFiles({ resource }: { resource: Resource }) {
  const { ref: panelRef, height } = useAvailablePanelHeight(300);
  const refs = useGetHfRefsQuery(resource);
  const branches = refs.currentData?.branches ?? [];
  const tags = refs.currentData?.tags ?? [];
  const [selected, setSelected] = useState('');
  const revision = selected || branches[0]?.name || 'main';
  const q = useGetHfFilesQuery({ ...resource, revision });
  const [search, setSearch] = useState('');
  const [file, setFile] = useState<HubFile | null>(null);
  const [confirm, setConfirm] = useState('');
  const [remove, removing] = useRemoveHfFileMutation();
  const deleteFile = async () => {
    if (!file || removing.isLoading || confirm !== file.path) return;
    try {
      const result = await remove({ ...resource, path: file.path, revision }).unwrap();
      reportReceipt(result, 'File deletion committed'); setFile(null);
    } catch (e) { toast.error(errorMessage(e)); }
  };
  const writable = branches.some(b => b.name === revision);
  const [edit, setEdit] = useState<'text' | 'branch' | 'deleteBranch' | null>(null);
  const [editName, setEditName] = useState('');
  const [content, setContent] = useState('');
  const [createBranch, creating] = useCreateHfBranchMutation();
  const [deleteBranch, deleting] = useDeleteHfBranchMutation();
  const [putText, saving] = usePutHfTextFileMutation();
  const editing = creating.isLoading || deleting.isLoading || saving.isLoading;
  const editValid = edit === 'deleteBranch' ? editName === revision : edit === 'branch' ? /^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$/.test(editName)
    : !!editName.trim() && new TextEncoder().encode(content).length <= 256 * 1024;
  const submitEdit = async () => {
    if (!edit || !editValid || editing) return;
    try {
      const result = edit === 'branch' ? await createBranch({ ...resource, branch: editName, startingPoint: revision }).unwrap()
        : edit === 'deleteBranch' ? await deleteBranch({ ...resource, branch: revision }).unwrap()
        : await putText({ ...resource, path: editName.trim(), revision, content }).unwrap();
      reportReceipt(result, edit === 'text' ? 'File committed' : edit === 'branch' ? 'Branch created' : 'Branch deleted');
      if (edit === 'branch') setSelected(editName);
      if (edit === 'deleteBranch') setSelected('main');
      setEdit(null);
    } catch (e) { toast.error(errorMessage(e)); }
  };
  const openEdit = (mode: 'text' | 'branch' | 'deleteBranch') => { setEdit(mode); setEditName(''); setContent(''); };
  const rows = (q.currentData ?? []).filter(f => f.path.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b) => a.path.localeCompare(b.path));
  const options = [...new Set(['main', ...branches.map(r => r.name), ...tags.map(r => r.name), revision])];
  const columns: Column<HubFile>[] = [
    { title: 'Path', render: f => <span className="font-mono text-xs break-all">{f.path}</span> },
    { title: 'Type', render: f => f.type },
    { title: 'Size', render: f => formatBytes(f.size) },
    { title: 'Actions', className: 'text-right', render: f => f.type === 'file' ? <div className="flex justify-end gap-1"><Button variant="ghost" size="icon" title="View file in Hub" aria-label="View file in Hub" asChild><a href={hubLink(resource) + '/blob/' + encodeURIComponent(revision) + '/' + f.path.split('/').map(encodeURIComponent).join('/')} rel="noreferrer" target="_blank"><ExternalLink className="size-4" /></a></Button>
      <Button variant="ghost" size="icon" className="text-destructive" title="Delete file" aria-label={`Delete ${f.path}`} disabled={!writable || removing.isLoading} onClick={() => { setFile(f); setConfirm(''); }}><Trash2 className="size-4" /></Button></div> : null },
  ];
  return <div ref={panelRef} style={{ height: height ?? 'min(60dvh, 640px)' }} className="flex min-h-0 min-w-0 flex-col gap-3 overflow-hidden">
    <div className="flex shrink-0 gap-2 flex-wrap"><Select value={revision} onValueChange={setSelected}><SelectTrigger className="w-52" aria-label="Revision"><SelectValue /></SelectTrigger><SelectContent>{options.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select><SearchField value={search} onChange={setSearch}/><Button variant="outline" onClick={() => { void refs.refetch(); void q.refetch(); }} disabled={q.isFetching || refs.isFetching}><RefreshCw className="size-4" /> Refresh files</Button>
    <Button asChild variant="outline"><a href={hubLink(resource) + '/tree/' + encodeURIComponent(revision)} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> Upload / manage in Hub</a></Button></div>
    <div className="flex shrink-0 flex-wrap gap-2">
      <Button size="sm" variant="outline" disabled={!writable || editing} onClick={() => openEdit('text')}><FilePlus className="size-4"/> Create / replace text file</Button>
      <Button size="sm" variant="outline" disabled={refs.isError || refs.isLoading || editing} onClick={() => openEdit('branch')}><GitBranch className="size-4"/> Create branch</Button>
      <Button size="sm" variant="outline" disabled={!writable || ['main','master'].includes(revision) || editing} onClick={() => openEdit('deleteBranch')}><Trash2 className="size-4"/> Delete branch</Button>
    </div>
    <Dialog open={edit !== null} onOpenChange={v => { if (!v && !editing) setEdit(null); }}><DialogContent><DialogHeader>
      <DialogTitle>{edit === 'text' ? 'Commit text file' : edit === 'branch' ? 'Create branch' : 'Delete branch'}</DialogTitle>
      <DialogDescription>{edit === 'text' ? `Commit UTF-8 text (max 256 KiB) to ${revision}. An existing file at this path will be replaced. Use Hub for large files.` : edit === 'branch' ? `Create a new branch from ${revision}.` : `Delete branch ${revision}. Type the branch name to confirm.`}</DialogDescription>
      </DialogHeader>
      <Input aria-label={edit === 'text' ? 'File path' : 'Branch name'} placeholder={edit === 'text' ? 'README.md' : 'Branch name'} value={editName} onChange={e => setEditName(e.target.value)} />
      {edit === 'text' && <textarea aria-label="File content" className="border rounded-md bg-background p-2 font-mono text-sm min-h-52 w-full" value={content} onChange={e => setContent(e.target.value)} />}
      <DialogFooter><Button variant="outline" disabled={editing} onClick={() => setEdit(null)}>Cancel</Button><Button variant={edit === 'deleteBranch' ? 'destructive' : 'default'} disabled={!editValid || editing} onClick={() => void submitEdit()}>{editing && <Loader2 className="size-4 animate-spin" />} Confirm</Button></DialogFooter>
    </DialogContent></Dialog>
    {refs.isError && <p className="text-sm text-destructive">Could not load refs. File deletion is disabled until a branch can be verified.</p>}
    {!writable && !refs.isError && <p className="text-xs text-muted-foreground">Select a branch to enable file deletion. Tags are read-only.</p>}
    <InventoryTable scrollable key={revision + search} rows={rows} columns={columns} rowKey={f => f.path} loading={q.isLoading} fetching={q.isFetching} error={q.isError} onRetry={() => void q.refetch()} />
    <Dialog open={!!file} onOpenChange={v => { if (!v && !removing.isLoading) setFile(null); }}><DialogContent><DialogHeader><DialogTitle>Delete repository file</DialogTitle><DialogDescription>Commit deletion of {file?.path} on {revision}. Type the complete file path.</DialogDescription></DialogHeader><Input aria-label="Confirm file path" value={confirm} onChange={e => setConfirm(e.target.value)}/><DialogFooter><Button variant="outline" disabled={removing.isLoading} onClick={() => setFile(null)}>Cancel</Button><Button variant="destructive" disabled={removing.isLoading || confirm !== file?.path} onClick={() => void deleteFile()}>{removing.isLoading && <Loader2 className="size-4 animate-spin" />} Delete file</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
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
        <TabsContent value="metadata"><pre className="overflow-auto rounded border bg-muted/30 p-4 text-xs max-h-[65vh]">{JSON.stringify(repo, null, 2)}</pre></TabsContent>
      </Tabs></>}
  </div>;
}
export default function HuggingFaceRepositoryDetailsPage({ kind }: { kind: 'models' | 'datasets' }) {
  const { accountId, owner, name } = useParams<{accountId:string;owner:string;name:string}>();
  if (!accountId || !owner || !name) return <p>Invalid repository route.</p>;
  return <RepositoryDetails key={kind + accountId + owner + name} resource={{ kind, accountId, owner, name }} />;
}
