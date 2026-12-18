import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Plus, RefreshCw, MoreHorizontal } from 'lucide-react';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useGetHuggingFaceAccountsQuery } from '../api/huggingFaceAccountApi';
import type { HuggingFaceAccount } from '../types/account.types';
import AddAccountModal from '../components/AddAccountModal';
import DeleteAccountModal from '../components/DeleteAccountModal';
import InventoryTable, { ResourceName, CompactStats, SearchField, type Column } from '../../shared/InventoryTable';
export default function HuggingFaceAccountsPage() {
  const [search, setSearch] = useState('');
  const [add, setAdd] = useState(false);
  const [remove, setRemove] = useState<HuggingFaceAccount | null>(null);
  const q = useGetHuggingFaceAccountsQuery();
  const accounts = q.data ?? [];
  const rows = accounts.filter(a => [a.name, a.fullname, a.email, a.accountId].some(v => v?.toLowerCase().includes(search.trim().toLowerCase()))).sort((a,b) => a.name.localeCompare(b.name));
  const to = (a: HuggingFaceAccount) => '/huggingface/accounts/' + encodeURIComponent(a.accountId);
  const columns: Column<HuggingFaceAccount>[] = [
    { title: 'Account', render: a => <ResourceName name={a.name} id={a.accountId} to={to(a)} icon={Users} /> },
    { title: 'Email', render: a => a.email || '—' },
    { title: 'Plan', render: a => a.isPro ? 'PRO' : 'Standard' },
    { title: 'Token role', render: a => a.tokenRole ?? '—' },
    { title: 'Synced', render: a => a.syncedAt ? new Date(a.syncedAt).toLocaleString() : '—', className: 'text-xs whitespace-nowrap' },
    { title: 'Actions', className: 'text-right', render: a => <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${a.name}`}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem asChild><Link to={to(a)}>Manage</Link></DropdownMenuItem>{['spaces','buckets','models','datasets'].map(k => <DropdownMenuItem key={k} asChild><Link to={`/huggingface/${k}?accountId=${encodeURIComponent(a.accountId)}`} className="capitalize">{k}</Link></DropdownMenuItem>)}<DropdownMenuItem className="text-destructive" onSelect={() => setRemove(a)}>Remove account</DropdownMenuItem></DropdownMenuContent></DropdownMenu> },
  ];
  return <div className="space-y-4"><AppPageHeader title="Accounts" icon={<Users className="size-6 text-blue-500" />} metadata={<CompactStats items={[{ label: 'Total', value: accounts.length }, { label: 'PRO', value: accounts.filter(a => a.isPro).length }, { label: 'Write tokens', value: accounts.filter(a => a.tokenRole === 'write').length }]} />} actions={<div className="flex gap-2"><Button variant="outline" disabled={q.isFetching} onClick={() => void q.refetch()}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`} /> Refresh</Button><Button onClick={() => setAdd(true)}><Plus className="size-4" /> Add account</Button></div>} />
    <SearchField value={search} onChange={setSearch} />
    <InventoryTable key={search} rows={rows} columns={columns} rowKey={a => a.accountId} loading={q.isLoading} fetching={q.isFetching} error={q.isError} onRetry={() => void q.refetch()} />
    <AddAccountModal open={add} onClose={() => setAdd(false)} /><DeleteAccountModal account={remove} onClose={() => setRemove(null)} />
  </div>;
}
