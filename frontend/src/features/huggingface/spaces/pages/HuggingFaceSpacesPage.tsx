import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Boxes, RefreshCw, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useGetHuggingFaceAccountsQuery } from '../../accounts/api/huggingFaceAccountApi';
import { useGetHuggingFaceSpacesQuery, useSyncHuggingFaceSpacesMutation, useSyncHuggingFaceSpaceMutation } from '../api/huggingFaceSpaceApi';
import { getSpaceDetailsPath, getSpaceIdentifier, type HuggingFaceSpace } from '../types/space.types';
import SpaceStatusBadge from '../components/SpaceStatusBadge';
import InventoryTable, { ResourceName, AccountFilter, CompactStats, SearchField, Visibility, type Column } from '../../shared/InventoryTable';
import ResourceActions, { CreateRepositoryDialog } from '../../shared/ResourceActions';
import { errorMessage } from '../../shared/hubManagementApi';

function SpaceRowActions({ space }: { space: HuggingFaceSpace }) {
  const identifier = getSpaceIdentifier(space);
  const [sync, { isLoading }] = useSyncHuggingFaceSpaceMutation();
  const refresh = async () => { try { await sync(identifier).unwrap(); toast.success('Space synchronized'); } catch (e) { toast.error(errorMessage(e)); } };
  return <ResourceActions resource={{ kind: 'spaces', accountId: identifier.accountId, owner: identifier.owner, name: identifier.spaceName }}
    privateValue={space.privateSpace} stage={space.stage} sdk={space.sdk} disabled={isLoading}
    extra={<DropdownMenuItem onSelect={() => void refresh()}>Sync status</DropdownMenuItem>} />;
}

export default function HuggingFaceSpacesPage() {
  const [params, setParams] = useSearchParams();
  const account = params.get('accountId') || 'all';
  const setAccount = (id: string) => { const p = new URLSearchParams(params); if (id === 'all') p.delete('accountId'); else p.set('accountId', id); setParams(p); };
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('all');
  const aq = useGetHuggingFaceAccountsQuery();
  const accounts = aq.data ?? [];
  const q = useGetHuggingFaceSpacesQuery();
  const [sync] = useSyncHuggingFaceSpacesMutation();
  const [syncing, setSyncing] = useState(false);
  const scope = (q.data ?? []).filter(s => account === 'all' || s.accountId === account);
  const rows = scope.filter(s => (stage === 'all' || (s.stage ?? 'UNKNOWN').toUpperCase() === stage) &&
    [s.spaceId, s.title, s.sdk, s.currentHardware].some(v => v?.toLowerCase().includes(search.trim().toLowerCase()))).sort((a,b) => a.spaceId.localeCompare(b.spaceId));
  const stages = [...new Set(scope.map(s => (s.stage ?? 'UNKNOWN').toUpperCase()))].sort();
  const syncAll = async () => {
    if (syncing) return;
    const targets = accounts.filter(a => account === 'all' || a.accountId === account);
    setSyncing(true); let failures = 0;
    try {
      for (const a of targets) { try { await sync(a.accountId).unwrap(); } catch { failures++; } }
      if (failures) toast.error(`Synced ${targets.length - failures}/${targets.length} accounts; ${failures} failed.`);
      else toast.success(`Synced ${targets.length} accounts`);
    } finally { setSyncing(false); }
  };
  const columns: Column<HuggingFaceSpace>[] = [
    { title: 'Space', render: s => <ResourceName name={s.title || s.spaceName} id={s.spaceId} to={getSpaceDetailsPath(s)} icon={Boxes} /> },
    { title: 'Status', render: s => <SpaceStatusBadge stage={s.sdk === 'static' ? 'STATIC' : s.stage} /> },
    { title: 'SDK', render: s => s.sdk ?? '—' },
    { title: 'Hardware', render: s => s.currentHardware ?? '—' },
    { title: 'Visibility', render: s => <Visibility value={s.privateSpace} /> },
    { title: 'Synced', render: s => s.syncedAt ? new Date(s.syncedAt).toLocaleString() : '—', className: 'whitespace-nowrap text-xs' },
    { title: 'Actions', render: s => <SpaceRowActions space={s} />, className: 'text-right' },
  ];
  return <div className="space-y-4">
    <AppPageHeader title="Spaces" icon={<Boxes className="size-6 text-blue-500" />} metadata={<CompactStats items={[
      { label: 'Total', value: scope.length }, { label: 'Running', value: scope.filter(s => s.stage === 'RUNNING').length },
      { label: 'Sleeping', value: scope.filter(s => s.stage === 'SLEEPING').length }, { label: 'Paused', value: scope.filter(s => s.stage === 'PAUSED').length },
    ]} />} actions={<div className="flex flex-wrap gap-2"><Button variant="outline" disabled={q.isFetching} onClick={() => { void q.refetch(); void aq.refetch(); }}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`} /> Refresh</Button>
      <Button variant="outline" disabled={syncing || !accounts.length || aq.isError} onClick={() => void syncAll()}>{syncing ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Sync {account === 'all' ? 'all' : 'account'}</Button>
      <CreateRepositoryDialog kind="spaces" accounts={accounts} accountId={account} />
    </div>} />
    {aq.isError && <p role="alert" className="text-sm text-destructive">Could not load accounts. Refresh to retry.</p>}
    <div className="flex flex-wrap gap-2"><SearchField value={search} onChange={setSearch} /><AccountFilter accounts={accounts} value={account} onChange={setAccount}/>
      <Select value={stage} onValueChange={setStage}><SelectTrigger className="w-40" aria-label="Runtime status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All states</SelectItem>{stages.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
    </div>
    <InventoryTable key={account + search + stage} rows={rows} columns={columns} rowKey={s => s.id} loading={q.isLoading} fetching={q.isFetching} error={q.isError} onRetry={() => void q.refetch()} empty="No Spaces in the local inventory. Sync the account or create a Space." />
  </div>;
}
