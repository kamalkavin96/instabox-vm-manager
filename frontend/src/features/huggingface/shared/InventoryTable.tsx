import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import AppCopyButton from '@/components/common/AppCopyButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { HuggingFaceAccount } from '../accounts/types/account.types';

export function ResourceName({ name, id, to, icon: Icon }: { name: string; id: string; to: string; icon: LucideIcon }) {
  return <div className="flex min-w-48 items-center gap-3">
    <div className="size-9 shrink-0 flex items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-400"><Icon className="size-4" /></div>
    <div className="min-w-0"><Link to={to} className="text-foreground font-semibold text-sm hover:underline">{name}</Link>
      <div className="flex items-center gap-1"><span title={id} className="text-muted-foreground max-w-72 truncate font-mono text-[11px]">{id}</span><AppCopyButton value={id} label="Resource ID" /></div>
    </div>
  </div>;
}
export function CompactStats({ items }: { items: { label: string; value: ReactNode }[] }) {
  return <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
    {items.map(i => <div key={i.label} className="flex items-center gap-2"><span className="text-muted-foreground">{i.label}</span><span className="font-semibold tabular-nums">{i.value}</span></div>)}
  </div>;
}
export function AccountFilter({ accounts, value, onChange, all = true, disabled }: { accounts: HuggingFaceAccount[]; value: string; onChange: (v: string) => void; all?: boolean; disabled?: boolean }) {
  return <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
    <SelectTrigger aria-label="Account" className="w-full sm:w-52"><SelectValue placeholder="Select account" /></SelectTrigger>
    <SelectContent>{all && <SelectItem value="all">All accounts</SelectItem>}
      {accounts.map(a => <SelectItem key={a.accountId} value={a.accountId}>{a.name}</SelectItem>)}
    </SelectContent>
  </Select>;
}
export function Visibility({ value }: { value?: boolean | null }) {
  return <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
    <span className={`size-2 rounded-full ${value == null ? 'bg-muted-foreground' : value ? 'bg-amber-500' : 'bg-emerald-500'}`} />
    {value == null ? 'Unknown' : value ? 'Private' : 'Public'}
  </span>;
}
export function SearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <Input className="w-full sm:max-w-xs" aria-label="Search" placeholder="Search resources..." value={value} onChange={e => onChange(e.target.value)} />;
}
export type Column<T> = { title: string; render: (row: T) => ReactNode; className?: string };
export default function InventoryTable<T>({ rows, columns, rowKey, loading, fetching, error, onRetry, empty = 'No resources found', scrollable = false }: {
  rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string | number;
  loading?: boolean; fetching?: boolean; error?: boolean; onRetry?: () => void; empty?: string; scrollable?: boolean;
}) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const index = Math.min(page, pages - 1);
  const visible = rows.slice(index * pageSize, (index + 1) * pageSize);
  const TableElement = scrollable ? 'table' : Table;
  return <div className={`relative min-w-0 rounded-md border bg-card overflow-hidden ${scrollable ? 'flex min-h-0 flex-1 flex-col' : ''}`} aria-busy={!!fetching}>
    <div aria-hidden className="absolute inset-x-0 top-0 h-0.5 pointer-events-none z-10 overflow-hidden">
      {fetching && <div className="h-full w-full bg-primary/70 animate-pulse" />}
    </div>
    {fetching && <span className="sr-only" role="status">Refreshing inventory</span>}
    {error && rows.length > 0 && <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-destructive border-b" role="alert">Refresh failed; showing last loaded data. {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Retry</Button>}</div>}
    <div className={scrollable ? 'min-h-0 flex-1 overflow-auto overscroll-contain' : 'overflow-x-auto'} tabIndex={scrollable ? 0 : undefined} aria-label={scrollable ? 'Repository files' : undefined}>
      <TableElement className="w-full caption-bottom text-sm">
        <TableHeader className={scrollable ? 'sticky top-0 z-10 bg-card' : 'bg-muted/40'}><TableRow>{columns.map(c => <TableHead key={c.title} className={`h-10 whitespace-nowrap ${c.className ?? ''}`}>{c.title}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {loading ? Array.from({ length: 5 }, (_, i) => <TableRow key={i}>{columns.map(c => <TableCell key={c.title}><Skeleton className="h-5 w-24" /></TableCell>)}</TableRow>)
          : error && !rows.length ? <TableRow><TableCell colSpan={columns.length} className="h-28 text-center"><div className="text-destructive mb-2">Unable to load resources.</div>{onRetry && <Button size="sm" variant="outline" onClick={onRetry}>Retry</Button>}</TableCell></TableRow>
          : visible.length ? visible.map(row => <TableRow key={rowKey(row)}>{columns.map(c => <TableCell key={c.title} className={`py-2 ${c.className ?? ''}`}>{c.render(row)}</TableCell>)}</TableRow>)
          : <TableRow><TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">{empty}</TableCell></TableRow>}
        </TableBody>
      </TableElement>
    </div>
    <div className="flex shrink-0 flex-wrap justify-between items-center gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
      <span>{rows.length ? index * pageSize + 1 : 0}–{Math.min((index + 1) * pageSize, rows.length)} of {rows.length}</span>
      <div className="flex items-center gap-2">
        <Select value={String(pageSize)} onValueChange={v => { setPageSize(Number(v)); setPage(0); }}>
          <SelectTrigger className="w-20 h-8" aria-label="Rows per page"><SelectValue /></SelectTrigger>
          <SelectContent>{[10,20,50,100].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
        </Select>
        <Button size="icon" variant="outline" className="size-8" aria-label="Previous page" disabled={index === 0} onClick={() => setPage(index - 1)}><ChevronLeft className="size-4" /></Button>
        <span>{index + 1} / {pages}</span>
        <Button size="icon" variant="outline" className="size-8" aria-label="Next page" disabled={index + 1 >= pages} onClick={() => setPage(index + 1)}><ChevronRight className="size-4" /></Button>
      </div>
    </div>
  </div>;
}
