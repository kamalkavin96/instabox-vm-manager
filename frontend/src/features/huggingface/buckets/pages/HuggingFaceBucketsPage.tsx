import ManagerAlias from '../../shared/ManagerAlias';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HardDrive, Plus, RefreshCw, Globe, Menu } from 'lucide-react';
import { setMobileSidebarOpen } from '@/store/slices/layoutSlice';
import SyncProgressButton from '../../shared/SyncProgressButton';
import { useBatchSync } from '../../shared/useBatchSync';
import { useDispatch } from 'react-redux';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetHuggingFaceAccountsQuery } from '../../accounts/api/huggingFaceAccountApi';
import { useGetHuggingFaceBucketsQuery, useSyncHuggingFaceBucketsQuietMutation, huggingFaceBucketApi } from '../api/huggingFaceBucketApi';
import { getBucketDetailsPath, formatBytes } from '../utils/bucket.utils';
import type { HuggingFaceBucket } from '../types/bucket.types';
import CreateBucketDialog from '../components/CreateBucketDialog';
import InventoryTable, { ResourceName, AccountFilter, SearchField, Visibility, type Column } from '../../shared/InventoryTable';

import BucketActions from '../components/BucketActions';

export default function HuggingFaceBucketsPage({ accountId, embedded = false }: { accountId?: string; embedded?: boolean } = {}) {
  const [params, setParams] = useSearchParams();
  const requested = accountId ?? params.get('accountId') ?? 'all';
  const setAccount = (id: string) => { if (batch.progress) return; const p = new URLSearchParams(params); if (id === 'all') p.delete('accountId'); else p.set('accountId', id); setParams(p); };
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [open, setOpen] = useState(false);
  const aq = useGetHuggingFaceAccountsQuery();
  const accounts = (aq.data ?? []).filter(a => !accountId || a.accountId === accountId);
  const account = accountId ?? (accounts.some(a => a.accountId === requested) ? requested : 'all');
  const q = useGetHuggingFaceBucketsQuery();
  const [sync] = useSyncHuggingFaceBucketsQuietMutation();
  const dispatch = useDispatch();
  const targets = accounts.filter(a => account === 'all' || a.accountId === account);
  const batch = useBatchSync('Buckets', id => sync(id).unwrap(), ids => {
    dispatch(huggingFaceBucketApi.util.invalidateTags([
      { type: 'HuggingFaceBucket', id: 'LIST' },
      ...ids.map(id => ({ type: 'HuggingFaceBucket' as const, id: `ACCOUNT:${id}` })),
    ]));
  });
  const scope = (q.data ?? []).filter(b => account === 'all' || b.accountId === account);
  const rows = scope.filter(b => (visibility === 'all' || (b.privateBucket == null ? 'unknown' : b.privateBucket ? 'private' : 'public') === visibility)
    && [b.bucketId,b.managerAlias].some(value=>value?.toLowerCase().includes(search.trim().toLowerCase()))).sort((a,b) => a.bucketId.localeCompare(b.bucketId));
  const columns: Column<HuggingFaceBucket>[] = [
    { title: 'Bucket', render: b => <ResourceName name={b.bucketName} id={b.bucketId} to={getBucketDetailsPath(b)} icon={HardDrive} /> },
    { title: 'Alias name', render: b => <ManagerAlias resource={{kind:'buckets',accountId:b.accountId,owner:b.owner,name:b.bucketName}} alias={b.managerAlias} description={b.managerDescription} disabled={!!batch.progress} /> },
    { title: 'Visibility', render: b => <Visibility value={b.privateBucket} /> },
    { title: 'Storage', render: b => formatBytes(b.size) },
    { title: 'Files', render: b => b.totalFiles?.toLocaleString() ?? '—' },
    { title: 'CDN regions', render: b => b.cdnRegions?.length ? <div className="flex max-w-64 flex-wrap gap-1">
      {b.cdnRegions.map((region, index) => <Badge key={`${region.provider}:${region.region}:${index}`} variant="outline" className="gap-1 whitespace-nowrap px-1.5 py-0.5 text-[10px] font-medium" title={`${region.provider} / ${region.region}`}><Globe className="size-3 shrink-0 text-blue-500" />{region.provider.toUpperCase()} · {region.region.toUpperCase()}</Badge>)}
    </div> : <span className="text-xs text-muted-foreground">—</span> },
    { title: 'Synced', render: b => b.syncedAt ? new Date(b.syncedAt).toLocaleString() : '—', className: 'whitespace-nowrap text-xs' },
    { title: 'Actions', render: b => <BucketActions bucket={b} disabled={!!batch.progress} />, className: 'text-right' },
  ];
  const stats = [
    { label: 'Total', value: scope.length },
    { label: 'Storage', value: formatBytes(scope.reduce((n,b) => n + (b.size ?? 0), 0)), title: 'Reported storage' },
    { label: 'Files', value: scope.reduce((n,b) => n + (b.totalFiles ?? 0), 0).toLocaleString(), title: 'Reported files' },
    { label: 'Private', value: scope.filter(b => b.privateBucket).length },
  ];
  return <div className="min-w-0 space-y-3">
    {/* Two compact rows; each scrolls horizontally on narrow screens rather than wrapping. */}
    <header className="min-w-0 rounded-lg border bg-card">
      <div data-slot="bucket-summary-row" className="min-w-0 overflow-x-auto overscroll-x-contain px-3 py-2">
        <div className="flex min-w-max flex-nowrap items-center gap-3">
          {!embedded && <div className="flex shrink-0 items-center gap-2">
            <Button type="button" variant="ghost" size="icon" className="size-8 md:hidden" aria-label="Open navigation" onClick={() => dispatch(setMobileSidebarOpen(true))}><Menu className="size-5" /></Button>
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-primary/5 text-primary"><HardDrive className="size-4" /></div>
            <h1 className="whitespace-nowrap text-lg font-semibold tracking-tight">Buckets</h1>
          </div>}
          <dl className={'flex min-w-max flex-nowrap items-center gap-x-4 whitespace-nowrap text-xs sm:text-sm ' + (embedded ? '' : 'ml-auto')}>
            {stats.map(item => <div key={item.label} title={item.title ?? item.label} className="flex shrink-0 items-center gap-1.5">
              <dt className="text-muted-foreground">{item.label}</dt>
              <dd className="font-semibold tabular-nums">{item.value}</dd>
            </div>)}
          </dl>
        </div>
      </div>
      <div data-slot="bucket-filter-row" className="min-w-0 overflow-x-auto overscroll-x-contain border-t px-3 py-2">
        <div className="flex min-w-max flex-nowrap items-center gap-2">
          <div className="w-40 shrink-0 sm:w-44 [&_input]:h-8"><SearchField value={search} onChange={setSearch} /></div>
          {!embedded && <div className="w-40 shrink-0 [&_button]:h-8 [&_button]:max-w-full"><AccountFilter accounts={accounts} value={account} onChange={setAccount} disabled={!!batch.progress} /></div>}
          <Select value={visibility} onValueChange={setVisibility}><SelectTrigger className="h-8 w-32 shrink-0" aria-label="Visibility"><SelectValue /></SelectTrigger><SelectContent>{['all','public','private','unknown'].map(v => <SelectItem key={v} value={v}>{v === 'all' ? 'All visibility' : v}</SelectItem>)}</SelectContent></Select>
          <div className="ml-auto flex shrink-0 flex-nowrap items-center gap-2">
            <Button size="sm" variant="outline" className="whitespace-nowrap" disabled={q.isFetching || !!batch.progress} onClick={() => { void q.refetch(); void aq.refetch(); }}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`} /> Refresh</Button>
            <div className="shrink-0 [&_button]:h-8"><SyncProgressButton progress={batch.progress} count={targets.length} disabled={aq.isError || q.isFetching} scoped={account !== 'all'} onClick={() => void batch.run(targets.map(a => a.accountId))} /></div>
            <Button size="sm" className="whitespace-nowrap" disabled={!accounts.length || !!batch.progress} onClick={() => setOpen(true)}><Plus className="size-4" /> Create bucket</Button>
          </div>
        </div>
      </div>
    </header>
    {aq.isError && <p role="alert" className="text-sm text-destructive">Could not load accounts. Refresh to retry.</p>}
    <InventoryTable key={account + search + visibility} rows={rows} columns={columns} rowKey={b => b.id} loading={q.isLoading} fetching={q.isFetching} error={q.isError} onRetry={() => void q.refetch()} empty="No buckets in the local inventory. Sync the account or create a bucket." />
    <CreateBucketDialog key={account} open={open} onOpenChange={setOpen} defaultAccountId={account === 'all' ? undefined : account} restrictAccountId={accountId} />
  </div>;
}
