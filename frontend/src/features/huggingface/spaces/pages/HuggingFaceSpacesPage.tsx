import ManagerAlias from '../../shared/ManagerAlias';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Boxes, RefreshCw, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import InventoryHeader from '../../shared/InventoryHeader';
import SyncProgressButton from '../../shared/SyncProgressButton';
import { useBatchSync } from '../../shared/useBatchSync';
import { useDispatch } from 'react-redux';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetHuggingFaceAccountsQuery } from '../../accounts/api/huggingFaceAccountApi';
import { useGetHuggingFaceSpacesQuery, useSyncHuggingFaceSpacesQuietMutation, useSyncHuggingFaceSpaceMutation, huggingFaceSpaceApi } from '../api/huggingFaceSpaceApi';
import { getSpaceDetailsPath, getSpaceIdentifier, type HuggingFaceSpace } from '../types/space.types';
import SpaceStatusBadge from '../components/SpaceStatusBadge';
import InventoryTable, { ResourceName, AccountFilter, SearchField, Visibility, type Column } from '../../shared/InventoryTable';
import ResourceActions, { CreateRepositoryDialog } from '../../shared/ResourceActions';
import { errorMessage } from '../../shared/hubManagementApi';
import { getSpaceAppUrl } from '../utils/spaceAppUrl';

function SpaceRowActions({ space, disabled }: { space: HuggingFaceSpace; disabled?: boolean }) {
  const identifier = getSpaceIdentifier(space);
  const [sync, { isLoading }] = useSyncHuggingFaceSpaceMutation();
  const refresh = async () => { try { await sync(identifier).unwrap(); toast.success('Space synchronized'); } catch (e) { toast.error(errorMessage(e)); } };
  return <ResourceActions resource={{ kind: 'spaces', accountId: identifier.accountId, owner: identifier.owner, name: identifier.spaceName }}
    appUrl={getSpaceAppUrl(space.host)} privateValue={space.privateSpace} stage={space.stage} sdk={space.sdk} disabled={isLoading || disabled}
    extraActions={[{ label: 'Sync status', icon: RefreshCw, onClick: () => void refresh() }]} />;
}

export default function HuggingFaceSpacesPage({ accountId, embedded = false }: { accountId?: string; embedded?: boolean } = {}) {
  const [params, setParams] = useSearchParams();
  const requested = accountId ?? params.get('accountId') ?? 'all';
  const setAccount = (id: string) => { if (batch.progress) return; const p = new URLSearchParams(params); if (id === 'all') p.delete('accountId'); else p.set('accountId', id); setParams(p); };
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('all');
  const [sdk, setSdk] = useState('all');
  const aq = useGetHuggingFaceAccountsQuery();
  const accounts = (aq.data ?? []).filter(a => !accountId || a.accountId === accountId);
  const account = accountId ?? (accounts.some(a => a.accountId === requested) ? requested : 'all');
  const q = useGetHuggingFaceSpacesQuery();
  const [sync] = useSyncHuggingFaceSpacesQuietMutation();
  const dispatch = useDispatch();
  const targets = accounts.filter(a => account === 'all' || a.accountId === account);
  const batch = useBatchSync('Spaces', id => sync(id).unwrap(), ids => {
    dispatch(huggingFaceSpaceApi.util.invalidateTags([
      { type: 'HuggingFaceSpace', id: 'LIST' },
      ...ids.map(id => ({ type: 'HuggingFaceSpace' as const, id: `ACCOUNT:${id}` })),
    ]));
  });
  const scope = (q.data ?? []).filter(s => account === 'all' || s.accountId === account);
  const rows = scope
    .filter(s =>
      (stage === 'all' || (s.stage ?? 'UNKNOWN').toUpperCase() === stage) &&
      (sdk === 'all' || (s.sdk?.trim() || 'UNKNOWN').toUpperCase() === sdk) &&
      [s.spaceId, s.title, s.sdk, s.currentHardware, s.managerAlias].some(v =>
        v?.toLowerCase().includes(search.trim().toLowerCase())
      )
    )
    .sort((a, b) => a.spaceId.localeCompare(b.spaceId));
  const stages = [...new Set(scope.map(s => (s.stage ?? 'UNKNOWN').toUpperCase()))].sort();
  const sdks = [...new Set(scope.map(s => (s.sdk?.trim() || 'UNKNOWN').toUpperCase()))].sort();
  const columns: Column<HuggingFaceSpace>[] = [
    { title: 'Space', render: s => <ResourceName name={s.title || s.spaceName} id={s.spaceId} to={getSpaceDetailsPath(s)} icon={Boxes} /> },
    { title: 'Alias name', render: s => <ManagerAlias resource={{ kind: 'spaces', accountId: s.accountId, owner: getSpaceIdentifier(s).owner, name: s.spaceName }} alias={s.managerAlias} description={s.managerDescription} disabled={!!batch.progress} /> },
    { title: 'Status', render: s => <SpaceStatusBadge stage={s.sdk === 'static' ? 'STATIC' : s.stage} /> },
    { title: 'SDK', render: s => s.sdk ?? '—' },
    { title: 'Hardware', render: s => s.currentHardware ?? '—' },
    { title: 'Visibility', render: s => <Visibility value={s.privateSpace} /> },
    {
      title: 'Application', render: s => {
        const url = getSpaceAppUrl(s.host);
        return url ? <a href={url} target="_blank" rel="noreferrer" title={url} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline whitespace-nowrap"><ExternalLink className="size-3.5" /> Open app</a> : <span className="text-xs text-muted-foreground">—</span>;
      }
    },
    { title: 'Synced', render: s => s.syncedAt ? new Date(s.syncedAt).toLocaleString() : '—', className: 'whitespace-nowrap text-xs' },
    { title: 'Actions', render: s => <SpaceRowActions space={s} disabled={!!batch.progress} />, className: 'text-right' },
  ];
  return <div className="space-y-4">
    <InventoryHeader title="Spaces" icon={Boxes} embedded={embedded} items={[
      { label: 'Total', value: scope.length }, { label: 'Running', value: scope.filter(s => s.stage === 'RUNNING').length },
      { label: 'Sleeping', value: scope.filter(s => s.stage === 'SLEEPING').length }, { label: 'Paused', value: scope.filter(s => s.stage === 'PAUSED').length },
    ]} actions={<div className="flex flex-wrap gap-2"><Button variant="outline" disabled={q.isFetching || !!batch.progress} onClick={() => { void q.refetch(); void aq.refetch(); }}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`} /> Refresh</Button>
      <SyncProgressButton progress={batch.progress} count={targets.length} disabled={aq.isError || q.isFetching} scoped={account !== 'all'} onClick={() => void batch.run(targets.map(a => a.accountId))} />
      <CreateRepositoryDialog kind="spaces" accounts={accounts} accountId={account} disabled={!!batch.progress} />
    </div>} />
    {aq.isError && <p role="alert" className="text-sm text-destructive">Could not load accounts. Refresh to retry.</p>}
    <div className="flex flex-wrap gap-2">
      <SearchField value={search} onChange={setSearch} />
      {!embedded && <AccountFilter accounts={accounts} value={account} onChange={setAccount} disabled={!!batch.progress} />}
      <Select value={stage} onValueChange={setStage}>
        <SelectTrigger className="w-40" aria-label="Runtime status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" side="bottom" align="start" sideOffset={4} avoidCollisions={false}>
          <SelectItem value="all">All states</SelectItem>
          {stages.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={sdk} onValueChange={setSdk}>
        <SelectTrigger className="w-40" aria-label="SDK">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" side="bottom" align="start" sideOffset={4} avoidCollisions={false}>
          <SelectItem value="all">All SDKs</SelectItem>
          {sdks.map(item => <SelectItem key={item} value={item}>{item}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
    <InventoryTable key={`${account}|${search}|${stage}|${sdk}`} rows={rows} columns={columns} rowKey={s => s.id} loading={q.isLoading} fetching={q.isFetching} error={q.isError} onRetry={() => void q.refetch()} empty="No Spaces in the local inventory. Sync the account or create a Space." />
  </div>;
}