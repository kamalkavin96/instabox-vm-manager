import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HardDrive, Plus, RefreshCw, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useGetHuggingFaceAccountsQuery } from '../../accounts/api/huggingFaceAccountApi';
import { useGetHuggingFaceBucketsQuery, useSyncHuggingFaceBucketsMutation, useSyncHuggingFaceBucketMutation, useDeleteHuggingFaceBucketMutation } from '../api/huggingFaceBucketApi';
import { getBucketDetailsPath, getBucketIdentifier, formatBytes } from '../utils/bucket.utils';
import type { HuggingFaceBucket } from '../types/bucket.types';
import CreateBucketDialog from '../components/CreateBucketDialog';
import RenameBucketDialog from '../components/RenameBucketDialog';
import ResourceActions from '../../shared/ResourceActions';
import { errorMessage } from '../../shared/hubManagementApi';
import InventoryTable, { ResourceName, AccountFilter, CompactStats, SearchField, Visibility, type Column } from '../../shared/InventoryTable';

function BucketActions({ bucket }: { bucket: HuggingFaceBucket }) {
  const identifier = getBucketIdentifier(bucket);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [sync, syncing] = useSyncHuggingFaceBucketMutation();
  const [remove, deleting] = useDeleteHuggingFaceBucketMutation();
  const refresh = async () => { try { await sync(identifier).unwrap(); toast.success('Bucket synchronized'); } catch (e) { toast.error(errorMessage(e)); } };
  const deleteBucket = async () => {
    if (deleting.isLoading || confirm !== bucket.bucketName) return;
    try { await remove(identifier).unwrap(); toast.success('Bucket deleted'); setDeleteOpen(false); }
    catch (e) { toast.error(errorMessage(e)); }
  };
  return <>
    <ResourceActions resource={{ kind: 'buckets', accountId: identifier.accountId, owner: identifier.owner, name: identifier.bucketName }}
      privateValue={bucket.privateBucket} disabled={syncing.isLoading || deleting.isLoading}
      extra={<><DropdownMenuItem onSelect={() => void refresh()}>Sync bucket</DropdownMenuItem><DropdownMenuItem onSelect={() => setRenameOpen(true)}>Rename</DropdownMenuItem><DropdownMenuItem className="text-destructive" onSelect={() => { setConfirm(''); setDeleteOpen(true); }}>Delete bucket</DropdownMenuItem></>} />
    <RenameBucketDialog bucket={bucket} open={renameOpen} onOpenChange={setRenameOpen} />
    <Dialog open={deleteOpen} onOpenChange={v => { if (!deleting.isLoading) setDeleteOpen(v); }}>
      <DialogContent><DialogHeader><DialogTitle>Delete {bucket.bucketName}?</DialogTitle><DialogDescription>This permanently deletes the remote bucket and every file in it. Type the bucket name to confirm.</DialogDescription></DialogHeader>
        <Input aria-label="Confirm bucket name" value={confirm} onChange={e => setConfirm(e.target.value)} />
        <DialogFooter><Button variant="outline" disabled={deleting.isLoading} onClick={() => setDeleteOpen(false)}>Cancel</Button><Button variant="destructive" disabled={deleting.isLoading || confirm !== bucket.bucketName} onClick={() => void deleteBucket()}>{deleting.isLoading && <Loader2 className="size-4 animate-spin" />} Delete bucket</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}

export default function HuggingFaceBucketsPage() {
  const [params, setParams] = useSearchParams();
  const account = params.get('accountId') || 'all';
  const setAccount = (id: string) => { const p = new URLSearchParams(params); if (id === 'all') p.delete('accountId'); else p.set('accountId', id); setParams(p); };
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [open, setOpen] = useState(false);
  const aq = useGetHuggingFaceAccountsQuery();
  const accounts = aq.data ?? [];
  const q = useGetHuggingFaceBucketsQuery();
  const [sync] = useSyncHuggingFaceBucketsMutation();
  const [syncing, setSyncing] = useState(false);
  const scope = (q.data ?? []).filter(b => account === 'all' || b.accountId === account);
  const rows = scope.filter(b => (visibility === 'all' || (b.privateBucket == null ? 'unknown' : b.privateBucket ? 'private' : 'public') === visibility)
    && b.bucketId.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b) => a.bucketId.localeCompare(b.bucketId));
  const syncAll = async () => {
    if (syncing) return;
    const targets = accounts.filter(a => account === 'all' || a.accountId === account);
    let failures = 0; setSyncing(true);
    try {
      for (const a of targets) { try { await sync(a.accountId).unwrap(); } catch { failures++; } }
      if (failures) toast.error(`Synced ${targets.length - failures}/${targets.length} accounts; ${failures} failed.`);
      else toast.success(`Synced ${targets.length} accounts`);
    } finally { setSyncing(false); }
  };
  const columns: Column<HuggingFaceBucket>[] = [
    { title: 'Bucket', render: b => <ResourceName name={b.bucketName} id={b.bucketId} to={getBucketDetailsPath(b)} icon={HardDrive} /> },
    { title: 'Visibility', render: b => <Visibility value={b.privateBucket} /> },
    { title: 'Storage', render: b => formatBytes(b.size) },
    { title: 'Files', render: b => b.totalFiles?.toLocaleString() ?? '—' },
    { title: 'CDN regions', render: b => <span className="text-xs">{b.cdnRegions?.map(r => `${r.provider.toUpperCase()}/${r.region.toUpperCase()}`).join(', ') || '—'}</span> },
    { title: 'Synced', render: b => b.syncedAt ? new Date(b.syncedAt).toLocaleString() : '—', className: 'whitespace-nowrap text-xs' },
    { title: 'Actions', render: b => <BucketActions bucket={b} />, className: 'text-right' },
  ];
  return <div className="space-y-4">
    <AppPageHeader title="Buckets" icon={<HardDrive className="size-6 text-blue-500" />} metadata={<CompactStats items={[
      { label: 'Total', value: scope.length }, { label: 'Reported storage', value: formatBytes(scope.reduce((n,b) => n + (b.size ?? 0), 0)) },
      { label: 'Reported files', value: scope.reduce((n,b) => n + (b.totalFiles ?? 0), 0).toLocaleString() },
      { label: 'Private', value: scope.filter(b => b.privateBucket).length },
    ]} />} actions={<div className="flex flex-wrap gap-2"><Button variant="outline" disabled={q.isFetching} onClick={() => { void q.refetch(); void aq.refetch(); }}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`} /> Refresh</Button>
      <Button variant="outline" disabled={syncing || !accounts.length || aq.isError} onClick={() => void syncAll()}>{syncing ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Sync {account === 'all' ? 'all' : 'account'}</Button>
      <Button disabled={!accounts.length} onClick={() => setOpen(true)}><Plus className="size-4" /> Create bucket</Button>
    </div>} />
    {aq.isError && <p role="alert" className="text-sm text-destructive">Could not load accounts. Refresh to retry.</p>}
    <div className="flex gap-2 flex-wrap"><SearchField value={search} onChange={setSearch} /><AccountFilter accounts={accounts} value={account} onChange={setAccount} />
      <Select value={visibility} onValueChange={setVisibility}><SelectTrigger className="w-40" aria-label="Visibility"><SelectValue /></SelectTrigger><SelectContent>{['all','public','private','unknown'].map(v => <SelectItem key={v} value={v}>{v === 'all' ? 'All visibility' : v}</SelectItem>)}</SelectContent></Select>
    </div>
    <InventoryTable key={account + search + visibility} rows={rows} columns={columns} rowKey={b => b.id} loading={q.isLoading} fetching={q.isFetching} error={q.isError} onRetry={() => void q.refetch()} empty="No buckets in the local inventory. Sync the account or create a bucket." />
    <CreateBucketDialog key={account} open={open} onOpenChange={setOpen} defaultAccountId={account === 'all' ? undefined : account} />
  </div>;
}
