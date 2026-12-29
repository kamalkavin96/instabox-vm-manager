import { useMemo, useState } from 'react';
import {
  AlertCircle, Boxes, Package, PackageCheck, FolderOpen, Settings2, Search,
  RefreshCw, Loader2, ChevronLeft, ChevronRight, Code2, Network, Shield,
  Wrench, File, Link2, Server, Database, BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useGetMachineSoftwareInventoryQuery } from '../../services/softwareInventoryApi';
import type { SoftwareInventoryCategory, SoftwareInventoryEntry } from '../../types/softwareInventory.types';
import { filterSoftwareEntries, softwarePage, inventorySize } from '../../utils/softwareInventory.utils';
import { serviceMatches } from '../../utils/softwareActions.utils';
import { AptManagementMenu, SoftwareActionDialog, SoftwareRowActions, type SelectedSoftwareAction } from '../software/SoftwareActions';

const CATEGORIES = [
  { id: 'manual', label: 'Manual packages', icon: PackageCheck, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10', detail: 'Explicitly selected APT packages', command: 'apt-mark showmanual' },
  { id: 'installed', label: 'Installed packages', icon: Boxes, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10', detail: 'All installed APT packages', command: 'apt list --installed' },
  { id: 'local', label: 'Local software', icon: FolderOpen, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10', detail: '/usr/local/bin and /opt', command: 'ls -la /usr/local/bin /opt' },
  { id: 'services', label: 'Services', icon: Settings2, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-500/10', detail: 'Enabled and disabled systemd services', command: 'systemctl list-unit-files --type=service' },
] as const;

const EMPTY: SoftwareInventoryEntry[] = [];

function categoryIcon(item: SoftwareInventoryEntry) {
  if (item.kind === 'service') return { Icon: Server, color: 'text-violet-600 dark:text-violet-400' };
  if (item.kind === 'directory') return { Icon: FolderOpen, color: 'text-amber-600 dark:text-amber-400' };
  if (item.kind === 'symlink') return { Icon: Link2, color: 'text-cyan-600 dark:text-cyan-400' };
  if (item.kind !== 'package') return { Icon: File, color: 'text-sky-600 dark:text-sky-400' };
  const section = item.group.split('/').at(-1)?.toLowerCase() || '';
  if (['devel', 'python', 'java', 'javascript', 'ruby', 'perl', 'interpreters', 'libdevel'].includes(section))
    return { Icon: Code2, color: 'text-violet-600 dark:text-violet-400' };
  if (['net', 'web', 'comm', 'mail'].includes(section))
    return { Icon: Network, color: 'text-cyan-600 dark:text-cyan-400' };
  if (['admin', 'shells', 'security', 'kernel'].includes(section))
    return { Icon: Shield, color: 'text-emerald-600 dark:text-emerald-400' };
  if (['database'].includes(section))
    return { Icon: Database, color: 'text-blue-600 dark:text-blue-400' };
  if (['libs', 'oldlibs'].includes(section))
    return { Icon: Boxes, color: 'text-indigo-600 dark:text-indigo-400' };
  if (['doc', 'text'].includes(section))
    return { Icon: BookOpen, color: 'text-amber-600 dark:text-amber-400' };
  if (['utils', 'misc'].includes(section))
    return { Icon: Wrench, color: 'text-orange-600 dark:text-orange-400' };
  return { Icon: Package, color: 'text-blue-600 dark:text-blue-400' };
}

function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = error.data;
    if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') return data.message;
  }
  return 'Unable to read inventory. Check the VM SSH configuration and retry.';
}

function SoftwareList({ machineId, category }: { machineId: string; category: SoftwareInventoryCategory }) {
  const { currentData: data, error, isFetching, isLoading, refetch } =
    useGetMachineSoftwareInventoryQuery({ machineId, category }, { refetchOnMountOrArgChange: 60 });
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('');
  const [page, setPage] = useState(1);
  const [serviceFilter, setServiceFilter] = useState('all');
  const [selectedAction, setSelectedAction] = useState<SelectedSoftwareAction | null>(null);
  const active = CATEGORIES.find(c => c.id === category)!;
  const items = data?.items ?? EMPTY;
  const groups = useMemo(() => [...new Set(items.map(item => item.group))].sort(), [items]);
  // A refresh may remove an entire section; fall back to all groups.
  const selectedGroup = groups.includes(group) ? group : '';
  const filtered = useMemo(() => filterSoftwareEntries(
    category === 'services' ? items.filter(item => serviceMatches(item, serviceFilter)) : items,
    search, selectedGroup), [items, search, selectedGroup, category, serviceFilter]);
  const paged = softwarePage(filtered, page);
  const packages = category === 'manual' || category === 'installed';
  const local = category === 'local';
  const headings = packages ? ['Package', 'Section', 'Version', 'Architecture']
    : local ? ['Name / path', 'Type', 'Owner', 'Permissions', 'Size']
    : ['Service', 'Runtime state', 'Unit-file state', 'Vendor preset'];

  return <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border bg-card">
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b p-3">
      <div className="flex min-w-0 items-center gap-2">
        <active.icon className={cn('size-5 shrink-0', active.color)} />
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{active.label}</h3>
          <p className="text-xs text-muted-foreground">{data ? items.length + ' entries' + (data.truncated ? ' (partial)' : '') : active.detail}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {data && <span className="text-xs text-muted-foreground">Updated {new Date(data.collectedAt).toLocaleTimeString()}</span>}
        {packages && <AptManagementMenu disabled={isFetching || Boolean(error) || !data} select={setSelectedAction}/>}
        <Button type="button" variant="outline" size="sm" disabled={isFetching} onClick={() => void refetch()}>
          {isFetching ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Refresh
        </Button>
      </div>
    </header>
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b p-3">
      <div className="relative min-w-44 flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/>
        <Input aria-label="Search software inventory" placeholder="Search name, version, section or path…" className="h-8 pl-8"
          value={search} onChange={event => { setSearch(event.target.value); setPage(1); }}/>
      </div>
      {groups.length > 1 && <select aria-label={local ? 'Filter directory' : 'Filter package section'}
        className="h-8 max-w-64 rounded-md border bg-background px-2 text-xs" value={selectedGroup}
        onChange={event => { setGroup(event.target.value); setPage(1); }}>
        <option value="">All {local ? 'directories' : 'sections'}</option>
        {groups.map(value => <option key={value} value={value}>{value}</option>)}
      </select>}
      {category === 'services' && <select aria-label="Filter services" className="h-8 rounded-md border bg-background px-2 text-xs"
        value={serviceFilter} onChange={event => { setServiceFilter(event.target.value); setPage(1); }}>
        <option value="all">All services</option><option value="enabled">Enabled</option><option value="disabled">Disabled</option>
        <option value="masked">Masked</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="failed">Failed</option>
      </select>}
      {data && <span className="text-xs text-muted-foreground">{filtered.length} matching</span>}
    </div>
    {error && <div role="alert" className="m-3 flex shrink-0 items-start gap-2 rounded-md border border-red-500/25 bg-red-500/5 p-3 text-xs text-red-700 dark:text-red-400">
      <AlertCircle className="size-4 shrink-0"/><div>{errorMessage(error)} {data && 'Showing previously retrieved data.'}</div>
    </div>}
    {data?.warnings.map(message => <div key={message} className="mx-3 mt-2 flex shrink-0 gap-2 rounded-md border border-amber-500/25 p-2 text-xs text-amber-700 dark:text-amber-400">
      <AlertCircle className="size-4 shrink-0"/>{message}
    </div>)}
    {category === 'services' && <p className="shrink-0 px-3 py-2 text-xs text-muted-foreground">Enabled means configured to start automatically; it does not mean the service is currently running.</p>}
    {local && <p className="shrink-0 px-3 py-2 text-xs text-muted-foreground">Direct entries only. A file or directory is not proof of an installed application.</p>}
    <div className="min-h-0 flex-1 overflow-auto">
      {(!data && (isLoading || isFetching)) ? <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-5 animate-spin"/> Reading VM software inventory…
      </div> : !data && error ? null : filtered.length === 0 ? <div className="grid min-h-48 place-items-center text-sm text-muted-foreground">
        {items.length ? 'No matching entries.' : 'No entries returned for this category.'}
      </div> : <table className="w-full min-w-[850px] border-collapse text-left text-xs">
        <thead className="sticky top-0 z-10 border-b bg-muted/95 text-muted-foreground">
          <tr>{[...headings, 'Actions'].map(name => <th key={name} scope="col" className="whitespace-nowrap px-3 py-2.5 font-medium">{name}</th>)}</tr>
        </thead>
        <tbody>
          {paged.rows.map(item => {
            const { Icon, color } = categoryIcon(item);
            return <tr key={item.path || item.name} className="border-b last:border-b-0 hover:bg-muted/40">
              <td className="max-w-[360px] px-3 py-2.5"><div className="flex min-w-0 items-center gap-2">
                <span className={cn('grid size-7 shrink-0 place-items-center rounded-md bg-muted', color)}><Icon className="size-4"/></span>
                <div className="min-w-0"><div className="break-all font-medium" title={item.name}>{item.name}</div>
                  {local && <div className="break-all text-[11px] text-muted-foreground" title={item.path ?? undefined}>{item.path}</div>}</div>
              </div></td>
              {packages ? <>
                <td className="px-3 py-2.5"><span className="rounded border bg-muted/50 px-1.5 py-0.5">{item.group}</span></td>
                <td className="break-all px-3 py-2.5 font-mono">{item.version || '—'}</td><td className="px-3 py-2.5">{item.architecture || '—'}</td>
              </> : local ? <>
                <td className="px-3 py-2.5 capitalize">{item.kind}</td><td className="px-3 py-2.5">{item.owner || '—'}</td>
                <td className="px-3 py-2.5 font-mono">{item.permissions || '—'}</td><td className="whitespace-nowrap px-3 py-2.5">{inventorySize(item.sizeBytes)}</td>
              </> : <>
                <td className="px-3 py-2.5"><span className={cn('rounded px-2 py-1 font-medium',
                  item.activeState === 'active' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : item.activeState === 'failed' ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-muted text-muted-foreground')}>{item.activeState || 'Unknown'}</span></td>
                <td className="px-3 py-2.5"><span className={cn('rounded px-2 py-1 font-medium',
                  item.state?.startsWith('enabled') ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : item.state?.startsWith('masked') ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                    : 'bg-muted text-muted-foreground')}>{item.state}</span></td>
                <td className="px-3 py-2.5">{item.preset || '—'}</td>
              </>}
              <td className="px-3 py-2.5"><SoftwareRowActions category={category} item={item}
                disabled={isFetching || Boolean(error)} select={setSelectedAction}/></td>
            </tr>;
          })}
        </tbody>
      </table>}
    </div>
    {data && <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-3 py-2">
      <span className="text-xs text-muted-foreground">{filtered.length} entries · Page {paged.page} of {paged.total}</span>
      <div className="flex items-center gap-1">
        <Button type="button" variant="outline" size="sm" disabled={paged.page <= 1} onClick={() => setPage(paged.page - 1)}><ChevronLeft className="size-4"/> Previous</Button>
        <Button type="button" variant="outline" size="sm" disabled={paged.page >= paged.total} onClick={() => setPage(paged.page + 1)}>Next <ChevronRight className="size-4"/></Button>
      </div>
    </footer>}
    {selectedAction && <SoftwareActionDialog machineId={machineId} category={category}
      selected={selectedAction} close={() => setSelectedAction(null)}/>}
  </section>;
}

export default function MachineSoftwareTab({ machineId }: Readonly<{ machineId: string }>) {
  const [category, setCategory] = useState<SoftwareInventoryCategory>('manual');
  return <div className="flex h-full min-h-0 min-w-0 flex-col gap-3">
    <div className="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {CATEGORIES.map(({ id, label, detail, icon: Icon, color, bg, command }) => <button
        key={id} type="button" aria-pressed={category === id} title={command}
        onClick={() => setCategory(id)}
        className={cn('flex min-w-0 items-center gap-3 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          category === id ? 'border-primary bg-primary/5' : 'bg-card hover:bg-muted/50')}>
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-md', bg, color)}><Icon className="size-5"/></span>
        <span className="min-w-0"><span className="block text-sm font-semibold">{label}</span><span className="block text-xs text-muted-foreground">{detail}</span></span>
      </button>)}
    </div>
    <SoftwareList key={machineId + ':' + category} machineId={machineId} category={category}/>
  </div>;
}
