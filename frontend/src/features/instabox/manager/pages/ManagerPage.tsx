import { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, CalendarClock, Clock3, RefreshCw, Search, Settings2 } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import MachineStatusBadge from '../../machines/components/MachineStatusBadge';
import { getInstaboxApiError } from '../../utils/instaboxApiError';
import JobConfigurationPanel from '../components/JobConfigurationPanel';
import CycleTraceDialog from '../components/CycleTraceDialog';
import { managerApi, useGetInstaboxManagerQuery, useUpdateInstaboxJobMutation,
  useUpdateInstaboxTargetsMutation, useResetInstaboxReviewMutation } from '../services/managerApi';
import type { CycleMachine, JobConfigRequest } from '../types/manager.types';
import { formatTime, nextAction, phaseLabel } from '../utils/schedule';

type Filter = 'all' | 'enabled' | 'disabled' | 'review';
type Confirmation = { kind: 'targets'; ids: string[]; enabled: boolean } | { kind: 'review'; id: string };
const PAGE_SIZE = 25;
const EMPTY: CycleMachine[] = [];

interface ManagerPageProps {
  jobKey?: string;
  backHref?: string;
}

export default function ManagerPage({ jobKey, backHref }: ManagerPageProps = {}) {
  const detailOnly = jobKey !== undefined;
  const cached = managerApi.endpoints.getInstaboxManager.useQueryState(undefined);
  const { data, isLoading, isFetching, isError, refetch } = useGetInstaboxManagerQuery(undefined, {
    pollingInterval: cached.data?.jobs.some(job => job.enabled || job.status === 'STOPPING') ? 15000 : 0,
    skipPollingIfUnfocused: true,
    refetchOnMountOrArgChange: true,
  });
  const [savePolicy, policyMutation] = useUpdateInstaboxJobMutation();
  const [saveTargets, targetMutation] = useUpdateInstaboxTargetsMutation();
  const [resetReview, resetMutation] = useResetInstaboxReviewMutation();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [detailId, setDetailId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirmation | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const catalog = data?.catalog ?? [];
  const activeJob = detailOnly
    ? catalog.find(entry => entry.job.jobKey === jobKey)
    : catalog.find(entry => entry.job.id === selectedJobId) ?? catalog[0];
  const isCycle = activeJob?.targetPanel === 'instabox-vm-cycle';
  const rows = data?.machines ?? EMPTY;
  const busy = policyMutation.isLoading || targetMutation.isLoading || resetMutation.isLoading;
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter(row => {
      if (filter === 'enabled' && !row.enabled) return false;
      if (filter === 'disabled' && row.enabled) return false;
      if (filter === 'review' && row.phase !== 'REVIEW') return false;
      return !term || [row.name, row.machineId, row.organizationId, row.state, row.phase].some(value => value?.toLowerCase().includes(term));
    });
  }, [rows, search, filter]);
  const maxPage = Math.max(0, Math.ceil(filtered.length / PAGE_SIZE) - 1);
  const currentPage = Math.min(page, maxPage);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const selected = visible.filter(row => selectedIds.has(row.machineId));
  const allSelected = visible.length > 0 && selected.length === visible.length;
  const detail = rows.find(row => row.machineId === detailId);
  const counts = { all: rows.length, enabled: rows.filter(row => row.enabled).length,
    disabled: rows.filter(row => !row.enabled).length, review: rows.filter(row => row.phase === 'REVIEW').length };

  function select(ids: string[], checked: boolean) {
    setSelectedIds(previous => {
      const next = new Set(previous);
      for (const id of ids) { if (checked) next.add(id); else next.delete(id); }
      return next;
    });
  }
  async function updatePolicy(request: JobConfigRequest) {
    try { await savePolicy(request).unwrap(); toast.success('Job configuration saved'); await refetch(); }
    catch (error) { toast.error(getInstaboxApiError(error).message); void refetch(); }
  }
  async function applyConfirmation() {
    if (!confirm) return;
    try {
      if (confirm.kind === 'targets') {
        await saveTargets({ machineIds: confirm.ids, enabled: confirm.enabled }).unwrap();
        setSelectedIds(new Set());
        toast.success(confirm.enabled ? 'Automation enabled for selected VMs' : 'Automation disabled for selected VMs');
      } else {
        await resetReview(confirm.id).unwrap();
        toast.success('Review reset');
      }
      setConfirm(null);
      await refetch();
    } catch (error) { toast.error(getInstaboxApiError(error).message); void refetch(); }
  }
  function changePage(next: number) { setPage(next); setSelectedIds(new Set()); }

  return (
    <div className="min-w-0 space-y-4">
      <AppPageHeader title={detailOnly ? activeJob?.name ?? 'Job details' : 'Job Manager'}
        subtitle={detailOnly ? activeJob?.description : undefined}
        breadcrumb={detailOnly ? 'Tools / Job Manager / Instabox' : undefined}
        icon={<CalendarClock className="size-6 text-blue-600 dark:text-blue-400" />}
        actions={<>
          {backHref && <Button asChild variant="outline"><Link to={backHref}><ArrowLeft /> Back</Link></Button>}
          <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={cn('size-4', isFetching && 'animate-spin')}/> Refresh
          </Button>
        </>}
        metadata={detailOnly ? (activeJob && <>
          <span className="rounded-sm bg-muted px-2 py-1 text-xs">{activeJob.job.enabled ? 'Enabled' : 'Disabled'}</span>
          <span className="rounded-sm bg-muted px-2 py-1 text-xs">{activeJob.job.status}</span>
        </>) : <>
          <span className="rounded-sm bg-muted px-2 py-1 text-xs"><strong>{catalog.length}</strong> Jobs</span>
          <span className="rounded-sm bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 px-2 py-1 text-xs"><strong>{catalog.filter(entry => entry.job.enabled).length}</strong> Enabled</span>
          <span className="rounded-sm bg-muted text-muted-foreground px-2 py-1 text-xs"><strong>{catalog.filter(entry => !entry.job.enabled).length}</strong> Disabled</span>
        </>}
      />
      {isLoading && <div className="flex min-h-40 items-center justify-center text-sm text-muted-foreground">
        <RefreshCw className="size-4 animate-spin mr-2"/> Loading automation…
      </div>}
      {isError && <div className="flex flex-wrap gap-2 items-center rounded-md border border-destructive/30 p-3 text-xs text-destructive">
        <AlertCircle className="size-4"/> Could not load the manager. Check the backend connection.
        <Button size="sm" variant="outline" onClick={() => void refetch()}>Retry</Button>
      </div>}
      {data && (
        <>
          <div className={cn('grid gap-3 items-start', !detailOnly && 'lg:grid-cols-[minmax(185px,235px)_minmax(0,1fr)]')}>
            {!detailOnly && <section className="rounded-md border bg-card min-w-0">
              <h2 className="border-b p-3 text-xs font-semibold flex items-center gap-1.5"><Settings2 className="size-3.5"/> Automation jobs</h2>
              <div className="p-2 space-y-1">
                {catalog.map(entry => (
                  <button key={entry.job.id} type="button" aria-pressed={entry.job.id === activeJob?.job.id}
                    disabled={busy} onClick={() => { setSelectedJobId(entry.job.id); setDetailId(null); setConfirm(null); setSelectedIds(new Set()); }}
                    className={cn('block w-full min-w-0 text-left rounded-md border p-2.5 space-y-1.5 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      entry.job.id === activeJob?.job.id ? 'border-blue-500/50 bg-blue-50/70 dark:bg-blue-950/30' : 'border-transparent')}>
                    <div className="flex items-center gap-2">
                      <span className={cn('size-2 shrink-0 rounded-full', entry.job.enabled ? 'bg-emerald-500' : 'bg-muted-foreground/50')} />
                      <span className="text-xs font-semibold break-words min-w-0">{entry.name}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">{entry.job.enabled ? 'Enabled' : 'Disabled'} · {entry.job.status}</div>
                    {entry.job.enabled && <div className="text-[11px] text-muted-foreground">Next: {formatTime(entry.job.nextRunAt)}</div>}
                  </button>
                ))}
                {!catalog.length && <p className="p-2 text-xs text-muted-foreground">No job processors registered.</p>}
              </div>
            </section>}
            {detailOnly && !activeJob && <p role="status" className="rounded-xl border p-4 text-sm text-muted-foreground">This job is no longer available. Go back to the provider job list.</p>}
            {activeJob && <JobConfigurationPanel key={activeJob.job.id + ':' + activeJob.job.configRevision}
              entry={activeJob} saving={busy || isError} onSave={request => void updatePolicy(request)} />}
          </div>
          {isCycle && (
          <section className="rounded-md border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 border-b">
              <h2 className="font-semibold text-sm flex items-center gap-1.5"><Clock3 className="size-4"/> Machine schedules <span className="text-[11px] font-normal text-muted-foreground">· {counts.enabled} opted in · {counts.review} need review</span></h2>
              <div className="flex flex-wrap items-center gap-2">
                {selected.length > 0 && <>
                  <Button variant="outline" size="sm" disabled={busy || isError} onClick={() => setConfirm({ kind: 'targets', ids: selected.map(r => r.machineId), enabled: true })}>Enable ({selected.length})</Button>
                  <Button variant="outline" size="sm" disabled={busy || isError} onClick={() => setConfirm({ kind: 'targets', ids: selected.map(r => r.machineId), enabled: false })}>Disable ({selected.length})</Button>
                </>}
                <div className="relative">
                  <Search className="absolute left-2 top-2 size-3.5 text-muted-foreground" />
                  <Input aria-label="Search machines" placeholder="Search VMs…" value={search} className="h-7 pl-7 w-44 text-xs"
                    onChange={event => { setSearch(event.target.value); changePage(0); }} />
                </div>
                <select aria-label="Filter schedules" value={filter} className="h-7 rounded-md border border-input bg-background px-2 text-xs"
                  onChange={event => { setFilter(event.target.value as Filter); changePage(0); }}>
                  <option value="all">All ({counts.all})</option>
                  <option value="enabled">Enabled ({counts.enabled})</option>
                  <option value="disabled">Disabled ({counts.disabled})</option>
                  <option value="review">Needs review ({counts.review})</option>
                </select>
              </div>
            </div>
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="w-10 pl-3"><Checkbox aria-label="Select all machines on page" disabled={!visible.length}
                    checked={allSelected ? true : selected.length ? 'indeterminate' : false}
                    onCheckedChange={checked => select(visible.map(row => row.machineId), checked === true)} /></TableHead>
                  {['Machine', 'Automation', 'State', 'Schedule', 'Next action', 'Last suspend', 'Last resume', 'Cooldown', 'Cycles', ''].map(label =>
                    <TableHead key={label} className="whitespace-nowrap text-xs">{label}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map(row => (
                  <TableRow key={row.machineId} data-state={selectedIds.has(row.machineId) ? 'selected' : undefined}>
                    <TableCell className="pl-3"><Checkbox aria-label={'Select ' + (row.name || row.machineId)} checked={selectedIds.has(row.machineId)}
                      onCheckedChange={checked => select([row.machineId], checked === true)} /></TableCell>
                    <TableCell className="min-w-40">
                      <div className="text-xs font-medium truncate">{row.name || row.machineId}</div>
                      <div className="font-mono text-[10px] text-muted-foreground truncate max-w-48" title={row.machineId}>{row.machineId}</div>
                    </TableCell>
                    <TableCell><Switch aria-label={'Automation for ' + (row.name || row.machineId)} checked={row.enabled} disabled={busy || isError}
                      onCheckedChange={enabled => setConfirm({ kind: 'targets', ids: [row.machineId], enabled })} size="sm"/></TableCell>
                    <TableCell><MachineStatusBadge state={row.state}/></TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className={cn('rounded-sm px-1.5 py-1 text-[11px] font-medium',
                        row.phase === 'REVIEW' ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                          : row.enabled && data.job.enabled ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' : 'bg-muted text-muted-foreground')}>
                        {phaseLabel(row, data.job.enabled)}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs min-w-36 whitespace-nowrap">{nextAction(row, data.job.enabled)}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap text-muted-foreground">{formatTime(row.lastSuspendedAt)}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap text-muted-foreground">{formatTime(row.lastResumedAt)}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap text-muted-foreground">{formatTime(row.cooldownUntil)}</TableCell>
                    <TableCell className="text-xs font-medium tabular-nums">{row.completedCycles}</TableCell>
                    <TableCell><Button variant="ghost" size="sm" onClick={() => setDetailId(row.machineId)}>Details</Button></TableCell>
                  </TableRow>
                ))}
                {!visible.length && <TableRow><TableCell colSpan={11} className="py-10 text-center text-xs text-muted-foreground">No matching machines.</TableCell></TableRow>}
              </TableBody>
            </Table>
            <div className="flex flex-wrap justify-between items-center gap-2 border-t p-3 text-xs text-muted-foreground">
              <span>{filtered.length} matching · {selected.length} selected on page</span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => changePage(currentPage - 1)} disabled={currentPage === 0}>Previous</Button>
                <span>{currentPage + 1} / {maxPage + 1}</span>
                <Button size="sm" variant="outline" onClick={() => changePage(currentPage + 1)} disabled={currentPage >= maxPage}>Next</Button>
              </div>
            </div>
          </section>
          )}
          {isCycle && detail && <CycleTraceDialog machine={detail} onClose={() => setDetailId(null)} busy={busy || isError}
            onReset={() => { setDetailId(null); setConfirm({ kind: 'review', id: detail.machineId }); }} />}
        </>
      )}
      {confirm && (
        <Dialog open onOpenChange={open => { if (!open && !busy) setConfirm(null); }}>
          <DialogContent showCloseButton={!busy} onEscapeKeyDown={event => { if (busy) event.preventDefault(); }}
            onInteractOutside={event => { if (busy) event.preventDefault(); }}>
            <DialogHeader>
              <DialogTitle>{confirm.kind === 'review' ? 'Reset manual review?' : (confirm.enabled ? 'Enable' : 'Disable') + ' automation?'}</DialogTitle>
              <DialogDescription>
                {confirm.kind === 'review' ? 'Inspect the provider state first. Resetting does not send a resume request or repeat an uncertain operation.'
                  : confirm.enabled ? 'Enable automation for ' + confirm.ids.length + ' VM(s). If the job is enabled, overdue running VMs may be suspended immediately.'
                  : 'Disable automation for ' + confirm.ids.length + ' VM(s). This does not cancel requests already accepted by the provider or resume suspended VMs.'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" disabled={busy} onClick={() => setConfirm(null)}>Cancel</Button>
              <Button disabled={busy || isError} onClick={() => void applyConfirmation()}>{busy ? 'Saving…' : 'Confirm'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
