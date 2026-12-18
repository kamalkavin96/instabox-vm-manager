import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { skipToken } from '@reduxjs/toolkit/query';
import { Brain, Database, RefreshCw, AlertCircle, Lock, Globe } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { formatBytes } from '../../buckets/utils/bucket.utils';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetHuggingFaceAccountsQuery } from '../../accounts/api/huggingFaceAccountApi';
import InventoryTable, { ResourceName, AccountFilter, SearchField, Visibility, type Column } from '../../shared/InventoryTable';
import InventoryHeader from '../../shared/InventoryHeader';
import ResourceActions, { CreateRepositoryDialog } from '../../shared/ResourceActions';
import { detailsPath, errorMessage, useListHfRepositoriesByAccountsQuery, type HubRepo, type Resource } from '../../shared/hubManagementApi';

type Row = HubRepo & { identifier: Resource; fullId: string };
export default function HuggingFaceRepositoriesPage({ kind, accountId, embedded = false }: { kind: 'models' | 'datasets'; accountId?: string; embedded?: boolean }) {
  const [params, setParams] = useSearchParams();
  const aq = useGetHuggingFaceAccountsQuery();
  const accounts = (aq.data ?? []).filter(a => !accountId || a.accountId === accountId);
  const requested = accountId ?? params.get('accountId') ?? 'all';
  const account = accounts.find(a => a.accountId === requested);
  const selected = requested === 'all' || !account ? 'all' : account.accountId;
  const targets = accounts.filter(a => selected === 'all' || a.accountId === selected);
  const select = (id: string) => { const p = new URLSearchParams(params); if (id === 'all') p.delete('accountId'); else p.set('accountId', id); setParams(p); };
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [syncing, setSyncing] = useState(false);
  const q = useListHfRepositoriesByAccountsQuery(targets.length ? { kind, accountIds: targets.map(a => a.accountId).sort() } : skipToken);
  const scope: Row[] = (q.currentData?.accounts ?? []).flatMap(group => {
    const a = accounts.find(x => x.accountId === group.accountId);
    if (!a) return [];
    return group.repositories.flatMap(repo => {
      const fullId = repo.id ?? repo.modelId ?? '';
      const [owner, name, ...rest] = fullId.split('/');
      if (!owner || !name || rest.length || owner.toLowerCase() !== a.name.toLowerCase()) return [];
      return [{ ...repo, fullId, identifier: { kind, accountId: a.accountId, owner, name } }];
    });
  });
  const rows = scope.filter(r => (visibility === 'all' || (r.private == null ? 'unknown' : r.private ? 'private' : 'public') === visibility)
    && (r.fullId.toLowerCase().includes(search.trim().toLowerCase()) || r.pipeline_tag?.toLowerCase().includes(search.trim().toLowerCase())))
    .sort((a,b) => a.fullId.localeCompare(b.fullId));
  const license = (row: Row) => row.tags?.find(tag => tag.startsWith('license:'))?.slice('license:'.length);
  const optionalColumns: Column<Row>[] = kind === 'datasets' ? [
    ...(scope.some(r => license(r)) ? [{ title: 'License', render: (r: Row) => license(r) ? <Badge variant="outline" className="text-[10px] whitespace-nowrap">{license(r)}</Badge> : '—' }] : []),
    ...(scope.some(r => r.gated != null) ? [{ title: 'Access', render: (r: Row) => r.gated == null ? '—' : <Badge variant="outline" className="whitespace-nowrap text-[10px]">{r.gated === false || r.gated === 'false' ? <><Globe className="size-3"/> Not gated</> : <><Lock className="size-3"/> {r.gated === 'manual' ? 'Manual' : r.gated === 'auto' ? 'Auto' : 'Gated'}</>}</Badge> }] : []),
    ...(scope.some(r => typeof r.usedStorage === 'number' && Number.isFinite(r.usedStorage)) ? [{ title: 'Storage', render: (r: Row) => formatBytes(r.usedStorage) }] : []),
    ...(scope.some(r => r.createdAt) ? [{ title: 'Created', render: (r: Row) => r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—', className: 'text-xs whitespace-nowrap' }] : []),
  ] : [];
  const columns: Column<Row>[] = [
    { title: kind === 'models' ? 'Model' : 'Dataset', render: r => <ResourceName name={r.identifier.name} id={r.fullId} to={detailsPath(r.identifier)} icon={kind === 'models' ? Brain : Database} /> },
    { title: 'Visibility', render: r => <Visibility value={r.private} /> },
    { title: kind === 'models' ? 'Task' : 'Tags', render: r => <span className="text-xs">{kind === 'models' ? r.pipeline_tag || '—' : r.tags?.slice(0, 3).join(', ') || '—'}</span> },
    ...optionalColumns,
    { title: 'Downloads', render: r => r.downloads?.toLocaleString() ?? '—' },
    { title: 'Likes', render: r => r.likes?.toLocaleString() ?? '—' },
    { title: 'Updated', render: r => r.lastModified ? new Date(r.lastModified).toLocaleString() : '—', className: 'text-xs whitespace-nowrap' },
    { title: 'Actions', render: r => <ResourceActions resource={r.identifier} privateValue={r.private} />, className: 'text-right' },
  ];
  const retry = () => { void aq.refetch(); if (targets.length && !q.isUninitialized) void q.refetch(); };
  // Models/datasets are live lists: synchronization is the actual provider refetch.
  // One request per account is already bounded by the existing batch query.
  const syncRepositories = async () => {
    if (!targets.length || q.isUninitialized || q.isFetching || syncing) return;
    setSyncing(true);
    try {
      const result = await q.refetch().unwrap();
      const failed = result.failedAccountIds.length;
      if (failed) toast.error(`${targets.length - failed}/${targets.length} accounts synchronized; ${failed} failed.`);
      else toast.success(`${kind === 'models' ? 'Models' : 'Datasets'} synchronized for ${targets.length} account(s)`);
    } catch (err) { toast.error(errorMessage(err)); }
    finally { setSyncing(false); }
  };
  const failures = q.currentData?.failedAccountIds ?? [];
  return <div className="space-y-4">
    <InventoryHeader title={kind === 'models' ? 'Models' : 'Datasets'} icon={kind === 'models' ? Brain : Database} embedded={embedded}
      items={[{ label: 'Total', value: scope.length }, { label: 'Private', value: scope.filter(r => r.private === true).length }, { label: 'Public', value: scope.filter(r => r.private === false).length }]}
      actions={<div className="flex gap-2 flex-wrap"><Button variant="outline" disabled={q.isFetching || aq.isFetching || syncing} onClick={retry}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`} /> Refresh</Button><Button variant="outline" disabled={q.isFetching || syncing || aq.isFetching || q.isUninitialized || !targets.length} onClick={() => void syncRepositories()}><RefreshCw className={`size-4 ${syncing ? 'animate-spin' : ''}`} />{syncing ? `Syncing ${targets.length}…` : selected === 'all' ? 'Sync all' : 'Sync account'}</Button><CreateRepositoryDialog kind={kind} accounts={accounts} accountId={selected === 'all' ? undefined : selected} disabled={syncing} /></div>} />
    <div className="flex gap-2 flex-wrap">{!embedded && <AccountFilter accounts={accounts} value={selected} onChange={select} disabled={syncing}/>}<SearchField value={search} onChange={setSearch}/><Select value={visibility} onValueChange={setVisibility}><SelectTrigger className="w-40" aria-label="Visibility"><SelectValue /></SelectTrigger><SelectContent>{['all','public','private','unknown'].map(v => <SelectItem key={v} value={v}>{v === 'all' ? 'All visibility' : v}</SelectItem>)}</SelectContent></Select></div>
    {failures.length > 0 && <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 flex flex-wrap items-center gap-2 text-sm" role="alert"><AlertCircle className="size-4 text-amber-500"/><span className="flex-1">Could not load {failures.length} account(s): {failures.map(id => accounts.find(a => a.accountId === id)?.name ?? id).join(', ')}.</span><Button size="sm" variant="outline" onClick={retry} disabled={q.isFetching}>Retry</Button></div>}
    <InventoryTable key={kind + selected + search + visibility} rows={rows} columns={columns} rowKey={r => r.identifier.accountId + ':' + r.fullId}
      loading={aq.isLoading || q.isLoading || (q.isFetching && !q.currentData)} fetching={q.isFetching} error={aq.isError || q.isError} onRetry={retry}
      empty={targets.length ? failures.length === targets.length ? 'No account could be loaded. Retry after checking permissions.' : 'No repositories found.' : 'Add a Hugging Face account first.'} />
  </div>;
}
