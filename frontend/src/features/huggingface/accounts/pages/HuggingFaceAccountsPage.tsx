import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useBatchSync } from '../../shared/useBatchSync';
import SyncProgressButton from '../../shared/SyncProgressButton';
import { Users, Plus, RefreshCw, MoreHorizontal, Settings2, Brain, Database, Boxes, HardDrive, Trash2 } from 'lucide-react';
import AppPageHeader from '@/components/common/AppPageHeader';
import AppCopyButton from '@/components/common/AppCopyButton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { huggingFaceAccountApi, useGetHuggingFaceAccountsQuery, useSyncHuggingFaceAccountQuietMutation } from '../api/huggingFaceAccountApi';
import { useGetHuggingFaceSpacesQuery } from '../../spaces/api/huggingFaceSpaceApi';
import { useGetHuggingFaceBucketsQuery } from '../../buckets/api/huggingFaceBucketApi';
import type { HuggingFaceAccount } from '../types/account.types';
import AddAccountModal from '../components/AddAccountModal';
import DeleteAccountModal from '../components/DeleteAccountModal';
import { PlanBadge, AccessBadge, VerificationBadge, BillingBadge } from '../components/AccountBadges';
import InventoryTable, { CompactStats, SearchField, type Column } from '../../shared/InventoryTable';
import { RESOURCE_MENU_CLASS, RESOURCE_ITEM_CLASS } from '../../shared/ResourceActions';
const links = [
  { name: 'Models', icon: Brain, tab: 'models' },
  { name: 'Datasets', icon: Database, tab: 'datasets' },
  { name: 'Spaces', icon: Boxes, tab: 'spaces' },
  { name: 'Buckets', icon: HardDrive, tab: 'buckets' },
];
export default function HuggingFaceAccountsPage() {
  const [search, setSearch] = useState('');
  const [add, setAdd] = useState(false);
  const [remove, setRemove] = useState<HuggingFaceAccount | null>(null);
  const q = useGetHuggingFaceAccountsQuery();
  const spaces = useGetHuggingFaceSpacesQuery();
  const buckets = useGetHuggingFaceBucketsQuery();
  const inventory = useMemo(() => {
    const counts = new Map<string, { spaces: number; buckets: number }>();
    for (const s of spaces.data ?? []) {
      const count = counts.get(s.accountId) ?? { spaces: 0, buckets: 0 };
      count.spaces++; counts.set(s.accountId, count);
    }
    for (const b of buckets.data ?? []) {
      const count = counts.get(b.accountId) ?? { spaces: 0, buckets: 0 };
      count.buckets++; counts.set(b.accountId, count);
    }
    return counts;
  }, [spaces.data, buckets.data]);
  const accounts = q.data ?? [];
  const dispatch = useDispatch();
  const [sync] = useSyncHuggingFaceAccountQuietMutation();
  const batch = useBatchSync('Accounts', id => sync(id).unwrap(), ids => {
    dispatch(huggingFaceAccountApi.util.invalidateTags([
      { type: 'HuggingFaceAccount', id: 'LIST' },
      ...ids.map(id => ({ type: 'HuggingFaceAccount' as const, id })),
    ]));
  });
  const rows = accounts.filter(a => [a.name, a.fullname, a.email, a.accountId, a.tokenDisplayName, a.tokenRole, a.billingMode].some(v => v?.toLowerCase().includes(search.trim().toLowerCase()))).sort((a,b) => a.name.localeCompare(b.name));
  const to = (a: HuggingFaceAccount) => '/huggingface/accounts/' + encodeURIComponent(a.accountId);
  const columns: Column<HuggingFaceAccount>[] = [
    { title: 'Account', render: a => <div className="flex min-w-56 gap-3 items-center">
      <Avatar className="size-10 shrink-0 border"><AvatarImage src={a.avatarUrl ?? undefined} alt={a.name}/><AvatarFallback>{a.name.slice(0,2).toUpperCase()}</AvatarFallback></Avatar>
      <div className="min-w-0"><Link to={to(a)} className="text-sm font-semibold hover:underline">{a.fullname || a.name}</Link><div className="text-xs text-muted-foreground">@{a.name}</div><div className="flex items-center gap-1"><span title={a.accountId} className="font-mono text-[10px] text-muted-foreground max-w-44 truncate">{a.accountId}</span><AppCopyButton value={a.accountId} label="Account ID"/></div></div>
    </div> },
    { title: 'Email', render: a => <div className="space-y-1"><span className="text-xs whitespace-nowrap">{a.email || '—'}</span><div><VerificationBadge account={a}/></div></div> },
    { title: 'Plan / billing', render: a => <div className="flex flex-col items-start gap-1"><PlanBadge account={a}/><BillingBadge account={a}/></div> },
    { title: 'Token access', render: a => <div className="space-y-1"><AccessBadge account={a}/><p className="text-xs text-muted-foreground max-w-36 truncate" title={a.tokenDisplayName ?? ''}>{a.tokenDisplayName || 'Unnamed token'}</p></div> },
    { title: 'Resources', render: a => <div className="flex items-center gap-1.5 whitespace-nowrap">
      <Link to={to(a)+'?tab=spaces'} className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs hover:bg-muted" title="Cached Spaces"><Boxes className="size-3.5 text-blue-500"/>{spaces.data && !spaces.isError ? inventory.get(a.accountId)?.spaces ?? 0 : '—'}</Link>
      <Link to={to(a)+'?tab=buckets'} className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs hover:bg-muted" title="Cached Buckets"><HardDrive className="size-3.5 text-violet-500"/>{buckets.data && !buckets.isError ? inventory.get(a.accountId)?.buckets ?? 0 : '—'}</Link>
    </div> },
    { title: 'Synced', render: a => a.syncedAt ? new Date(a.syncedAt).toLocaleString() : '—', className: 'text-xs whitespace-nowrap' },
    { title: 'Actions', className: 'text-right', render: a => <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${a.name}`}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={6} className={RESOURCE_MENU_CLASS}><DropdownMenuItem className={RESOURCE_ITEM_CLASS} asChild><Link to={to(a)}><Settings2/> Manage account</Link></DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem className={RESOURCE_ITEM_CLASS} disabled={!!batch.progress || q.isFetching} onSelect={() => void batch.run([a.accountId])}><RefreshCw/> Sync account</DropdownMenuItem>{links.map(({name, icon: Icon, tab}) => <DropdownMenuItem key={tab} className={RESOURCE_ITEM_CLASS} asChild><Link to={to(a)+'?tab='+tab}><Icon/>{name}</Link></DropdownMenuItem>)}<DropdownMenuSeparator/><DropdownMenuItem className={`${RESOURCE_ITEM_CLASS} text-destructive focus:text-destructive`} disabled={!!batch.progress} onSelect={() => setRemove(a)}><Trash2/>Remove account</DropdownMenuItem></DropdownMenuContent></DropdownMenu> },
  ];
  return <div className="space-y-4"><AppPageHeader title="Accounts" icon={<Users className="size-6 text-blue-500" />} metadata={<CompactStats items={[{ label: 'Total', value: accounts.length }, { label: 'PRO', value: accounts.filter(a => a.isPro).length }, { label: 'Verified', value: accounts.filter(a => a.emailVerified).length }, { label: 'Write tokens', value: accounts.filter(a => a.tokenRole === 'write').length }]} />} actions={<div className="flex flex-wrap gap-2"><Button variant="outline" disabled={q.isFetching || !!batch.progress} onClick={() => { void q.refetch(); void spaces.refetch(); void buckets.refetch(); }}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`} /> Refresh</Button><SyncProgressButton progress={batch.progress} count={accounts.length} disabled={q.isFetching || q.isError} onClick={() => void batch.run(accounts.map(a => a.accountId))} /><Button disabled={!!batch.progress} onClick={() => setAdd(true)}><Plus className="size-4" /> Add account</Button></div>} />
    <SearchField value={search} onChange={setSearch} />
    <InventoryTable key={search} rows={rows} columns={columns} rowKey={a => a.accountId} loading={q.isLoading} fetching={q.isFetching} error={q.isError} onRetry={() => void q.refetch()} />
    <AddAccountModal open={add} onClose={() => setAdd(false)} /><DeleteAccountModal account={remove} onClose={() => setRemove(null)} />
  </div>;
}
