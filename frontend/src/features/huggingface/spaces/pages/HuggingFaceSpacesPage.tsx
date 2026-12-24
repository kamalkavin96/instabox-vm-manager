import ManagerAlias from '../../shared/ManagerAlias';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Boxes, RefreshCw, ExternalLink, Activity, Play, Square, ListChecks } from 'lucide-react';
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
import SpaceBulkDialog, { spaceBulkActive, useSpaceBulkActive } from '../components/SpaceBulkDialog';
import { bulkKey, runtimeStage, offStages, activeStages, type BulkAction } from '../utils/spaceBulkOperations';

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
  const setAccount = (id: string) => { if (batch.progress || spaceBulkActive()) return; setSelected(new Set()); const p = new URLSearchParams(params); if (id === 'all') p.delete('accountId'); else p.set('accountId', id); setParams(p); };
  const [search, setSearch] = useState('');
  const [stage, setStage] = useState('all');
  const [sdk, setSdk] = useState('all');
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [bulk, setBulk] = useState<{ action: BulkAction; targets: HuggingFaceSpace[] } | null>(null);
  const bulkActive = useSpaceBulkActive();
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
  const locked = !!batch.progress || bulkActive;
  const selectionLocked = locked || !!bulk || aq.isLoading || aq.isError || q.isFetching || q.isError;
  const scope = (q.data ?? []).filter(s => account === 'all' || s.accountId === account);
  const rows = scope
    .filter(s =>
      (stage === 'all' || (stage === 'power-off' ? offStages.includes(runtimeStage(s)) :
        stage === 'power-on' ? activeStages.includes(runtimeStage(s)) : runtimeStage(s) === stage)) &&
      (sdk === 'all' || (s.sdk?.trim() || 'UNKNOWN').toUpperCase() === sdk) &&
      [s.spaceId, s.title, s.sdk, s.currentHardware, s.managerAlias].some(v =>
        v?.toLowerCase().includes(search.trim().toLowerCase())
      )
    )
    .sort((a, b) => a.spaceId.localeCompare(b.spaceId));
  const stages = [...new Set([...scope.map(runtimeStage), ...(stage === 'all' || stage === 'power-off' || stage === 'power-on' ? [] : [stage])])].sort();
  const selectedRows = rows.filter(s => selected.has(bulkKey(s)));
  const allSelected = rows.length > 0 && rows.every(s => selected.has(bulkKey(s)));
  const startBulk = (action: BulkAction) => {
    if (locked || spaceBulkActive() || aq.isLoading || aq.isError || q.isError || q.isFetching || !selectedRows.length) return;
    setBulk({ action, targets: selectedRows });
  };
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map(bulkKey)));
  const toggleOne = (space: HuggingFaceSpace) => setSelected(previous => {
    const next = new Set(previous);
    const key = bulkKey(space);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });
  const sdks = [...new Set(scope.map(s => (s.sdk?.trim() || 'UNKNOWN').toUpperCase()))].sort();
  const columns: Column<HuggingFaceSpace>[] = [
    { title: 'Select', className: 'w-12 text-center', render: s =>
      <input type="checkbox" className="size-4 accent-primary align-middle" aria-label={'Select ' + s.spaceId}
        disabled={selectionLocked} checked={selected.has(bulkKey(s))} onChange={() => toggleOne(s)} /> },
    { title: 'Space', render: s => <ResourceName name={s.title || s.spaceName} id={s.spaceId} to={getSpaceDetailsPath(s)} icon={Boxes} /> },
    { title: 'Alias name', render: s => <ManagerAlias resource={{ kind: 'spaces', accountId: s.accountId, owner: getSpaceIdentifier(s).owner, name: s.spaceName }} alias={s.managerAlias} description={s.managerDescription} disabled={locked || !!bulk} /> },
    { title: 'Status', render: s => <SpaceStatusBadge stage={runtimeStage(s)} /> },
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
    { title: 'Actions', render: s => <SpaceRowActions space={s} disabled={locked || !!bulk} />, className: 'text-right' },
  ];
  return <div className="space-y-4">
    <InventoryHeader title="Spaces" icon={Boxes} embedded={embedded} items={[
      { label: 'Total', value: scope.length }, { label: 'Running', value: scope.filter(s => runtimeStage(s) === 'RUNNING').length },
      { label: 'Sleeping', value: scope.filter(s => runtimeStage(s) === 'SLEEPING').length }, { label: 'Paused', value: scope.filter(s => runtimeStage(s) === 'PAUSED').length }, { label: 'Stopped', value: scope.filter(s => runtimeStage(s) === 'STOPPED').length },
    ]} actions={<div className="flex flex-wrap gap-2"><Button variant="outline" disabled={q.isFetching || locked || !!bulk} onClick={() => { void q.refetch(); void aq.refetch(); }}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`} /> Refresh</Button>
      <SyncProgressButton progress={batch.progress} count={targets.length} disabled={aq.isError || q.isFetching || bulkActive || !!bulk} scoped={account !== 'all'} onClick={() => { if (!spaceBulkActive()) void batch.run(targets.map(a => a.accountId)); }} />
      <CreateRepositoryDialog kind="spaces" accounts={accounts} accountId={account} disabled={locked || !!bulk} />
    </div>} />
    {aq.isError && <p role="alert" className="text-sm text-destructive">Could not load accounts. Refresh to retry.</p>}
    <div className="flex flex-wrap gap-2">
      <SearchField value={search} onChange={value => { setSearch(value); setSelected(new Set()); }} />
      {!embedded && <AccountFilter accounts={accounts} value={account} onChange={setAccount} disabled={locked || !!bulk} />}
      <Select value={stage} disabled={locked || !!bulk} onValueChange={value => { setStage(value); setSelected(new Set()); }}>
        <SelectTrigger className="w-40" aria-label="Runtime status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" side="bottom" align="start" sideOffset={4} avoidCollisions={false}>
          <SelectItem value="all">All states</SelectItem>
          <SelectItem value="power-off">Powered off / sleeping</SelectItem>
          <SelectItem value="power-on">Running / starting</SelectItem>
          {stages.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={sdk} disabled={locked || !!bulk} onValueChange={value => { setSdk(value); setSelected(new Set()); }}>
        <SelectTrigger className="w-40" aria-label="SDK">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" side="bottom" align="start" sideOffset={4} avoidCollisions={false}>
          <SelectItem value="all">All SDKs</SelectItem>
          {sdks.map(item => <SelectItem key={item} value={item}>{item}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
    <div className="flex flex-wrap items-center gap-2 rounded-md border bg-card px-3 py-2">
      <label className="flex items-center gap-2 text-xs font-medium whitespace-nowrap">
        <input type="checkbox" className="size-4 accent-primary" checked={allSelected} disabled={selectionLocked || !rows.length}
          onChange={toggleAll} aria-label="Select all matching Spaces across pages" />
        Select all {rows.length} matching
      </label>
      <span className="text-xs text-muted-foreground tabular-nums">{selectedRows.length} selected</span>
      <Button size="sm" variant="ghost" disabled={locked || !!bulk || !selected.size} onClick={() => setSelected(new Set())}>Clear</Button>
      <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
        <Button size="sm" variant="outline" disabled={selectionLocked || !selectedRows.length} onClick={() => startBulk('check')}><RefreshCw className="size-3.5" /> Check status</Button>
        <Button size="sm" variant="outline" disabled={selectionLocked || !selectedRows.length} onClick={() => startBulk('watch')}><Activity className="size-3.5" /> Keep checking</Button>
        <Button size="sm" variant="outline" disabled={selectionLocked || !selectedRows.length} onClick={() => startBulk('activate')}><Play className="size-3.5 text-emerald-500" /> Start / Resume</Button>
        <Button size="sm" variant="outline" disabled={selectionLocked || !selectedRows.length} onClick={() => startBulk('stop')}><Square className="size-3.5 text-amber-500" /> Stop / Pause</Button>
        <Button size="sm" variant="outline" disabled={selectionLocked || !selectedRows.length} onClick={() => startBulk('restart')}><ListChecks className="size-3.5" /> More</Button>
      </div>
      {bulkActive && !bulk && <span className="text-xs text-muted-foreground">Another Spaces bulk queue is running.</span>}
    </div>
    {bulk && <SpaceBulkDialog targets={bulk.targets} initialAction={bulk.action} accountSyncActive={!!batch.progress} onClose={() => setBulk(null)} />}
    <InventoryTable key={`${account}|${search}|${stage}|${sdk}`} rows={rows} columns={columns} rowKey={bulkKey} loading={q.isLoading} fetching={q.isFetching} error={q.isError} onRetry={() => void q.refetch()} empty="No Spaces in the local inventory. Sync the account or create a Space." />
  </div>;
}