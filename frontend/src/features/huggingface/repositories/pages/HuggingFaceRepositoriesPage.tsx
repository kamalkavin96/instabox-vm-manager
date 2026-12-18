import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { skipToken } from '@reduxjs/toolkit/query';
import { Brain, Database, RefreshCw } from 'lucide-react';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetHuggingFaceAccountsQuery } from '../../accounts/api/huggingFaceAccountApi';
import InventoryTable, { ResourceName, AccountFilter, CompactStats, SearchField, Visibility, type Column } from '../../shared/InventoryTable';
import ResourceActions, { CreateRepositoryDialog } from '../../shared/ResourceActions';
import { detailsPath, useListHfRepositoriesQuery, type HubRepo, type Resource } from '../../shared/hubManagementApi';

type Row = HubRepo & { identifier: Resource; fullId: string };
export default function HuggingFaceRepositoriesPage({ kind }: { kind: 'models' | 'datasets' }) {
  const [params, setParams] = useSearchParams();
  const aq = useGetHuggingFaceAccountsQuery();
  const accounts = aq.data ?? [];
  const requested = params.get('accountId');
  const account = accounts.find(a => a.accountId === requested) ?? accounts[0];
  const select = (id: string) => { const p = new URLSearchParams(params); p.set('accountId', id); setParams(p); };
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState('all');
  const q = useListHfRepositoriesQuery(account ? { kind, accountId: account.accountId } : skipToken, { refetchOnMountOrArgChange: true });
  const scope: Row[] = (q.currentData ?? []).flatMap(repo => {
    const fullId = repo.id ?? repo.modelId ?? '';
    const [owner, name, ...rest] = fullId.split('/');
    if (!owner || !name || rest.length || !account || owner.toLowerCase() !== account.name.toLowerCase()) return [];
    return [{ ...repo, fullId, identifier: { kind, accountId: account.accountId, owner, name } }];
  });
  const rows = scope.filter(r => (visibility === 'all' || (r.private == null ? 'unknown' : r.private ? 'private' : 'public') === visibility)
    && (r.fullId.toLowerCase().includes(search.trim().toLowerCase()) || r.pipeline_tag?.toLowerCase().includes(search.trim().toLowerCase())))
    .sort((a,b) => a.fullId.localeCompare(b.fullId));
  const columns: Column<Row>[] = [
    { title: kind === 'models' ? 'Model' : 'Dataset', render: r => <ResourceName name={r.identifier.name} id={r.fullId} to={detailsPath(r.identifier)} icon={kind === "models" ? Brain : Database} /> },
    { title: 'Visibility', render: r => <Visibility value={r.private} /> },
    { title: kind === 'models' ? 'Task' : 'Tags', render: r => <span className="text-xs">{kind === 'models' ? r.pipeline_tag || '—' : r.tags?.slice(0, 3).join(', ') || '—'}</span> },
    { title: 'Downloads', render: r => r.downloads?.toLocaleString() ?? '—' },
    { title: 'Likes', render: r => r.likes?.toLocaleString() ?? '—' },
    { title: 'Updated', render: r => r.lastModified ? new Date(r.lastModified).toLocaleString() : '—', className: 'text-xs whitespace-nowrap' },
    { title: 'Actions', render: r => <ResourceActions resource={r.identifier} privateValue={r.private} />, className: 'text-right' },
  ];
  return <div className="space-y-4"><AppPageHeader title={kind === 'models' ? 'Models' : 'Datasets'} icon={kind === 'models' ? <Brain className="size-6 text-blue-500" /> : <Database className="size-6 text-blue-500" />}
    metadata={<CompactStats items={[{ label: 'Total', value: scope.length }, { label: 'Private', value: scope.filter(r => r.private === true).length }, { label: 'Public', value: scope.filter(r => r.private === false).length }]} />}
    actions={<div className="flex gap-2 flex-wrap"><Button variant="outline" disabled={q.isFetching || aq.isFetching} onClick={() => { void aq.refetch(); if (account) void q.refetch(); }}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`} /> Refresh</Button><CreateRepositoryDialog kind={kind} accounts={accounts} accountId={account?.accountId} onCreated={select} /></div>} />
    <div className="flex gap-2 flex-wrap"><AccountFilter accounts={accounts} value={account?.accountId ?? ''} onChange={select} all={false} /><SearchField value={search} onChange={setSearch} /><Select value={visibility} onValueChange={setVisibility}><SelectTrigger className="w-40" aria-label="Visibility"><SelectValue /></SelectTrigger><SelectContent>{['all','public','private','unknown'].map(v => <SelectItem key={v} value={v}>{v === 'all' ? 'All visibility' : v}</SelectItem>)}</SelectContent></Select></div>
    <InventoryTable key={kind + account?.accountId + search + visibility} rows={rows} columns={columns} rowKey={r => r.fullId} loading={aq.isLoading || q.isLoading} fetching={q.isFetching} error={aq.isError || q.isError} onRetry={() => { if (aq.isError) void aq.refetch(); if (account) void q.refetch(); }} empty={account ? 'No repositories found for this account.' : 'Add a Hugging Face account first.'} />
  </div>;
}
