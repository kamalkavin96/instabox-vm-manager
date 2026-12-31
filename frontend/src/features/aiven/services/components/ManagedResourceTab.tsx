import { useEffect, useState } from 'react';
import {
  Database, Network, Search, Users, Plus, RefreshCw, Trash2, ShieldCheck,
  Loader2, TriangleAlert, CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { AivenService } from '../types/aivenService.types';
import type { ManagedResource, ResourceKind, ResourceCreateRequest } from '../types/aivenManagedResource.types';
import { createManagedResource, deleteManagedResource, listManagedResources } from '../services/aivenManagedResourceApi';
import { formatResourceValue, isValidCreateName, validInteger } from '../utils/managedResources.utils';

export const RESOURCE_TABS = {
  databases: { value: 'databases', label: 'Databases', singular: 'database', icon: Database, color: 'text-blue-500', columns: [] },
  topics: { value: 'topics', label: 'Topics', singular: 'topic', icon: Network, color: 'text-violet-500', columns: [
    ['partitions', 'Partitions'], ['replication', 'Replicas'], ['state', 'State'],
    ['cleanup_policy', 'Cleanup policy'], ['retention_hours', 'Retention (h)'],
  ] },
  indexes: { value: 'indexes', label: 'Indexes', singular: 'index', icon: Search, color: 'text-orange-500', columns: [
    ['health', 'Health'], ['status', 'Status'], ['docs', 'Documents'], ['size', 'Size'],
    ['number_of_shards', 'Shards'], ['number_of_replicas', 'Replicas'],
  ] },
  users: { value: 'users', label: 'Users', singular: 'user', icon: Users, color: 'text-emerald-500', columns: [['type', 'Type']] },
} as const;

type Props = { service: AivenService; kind: ResourceKind };
type Modal = { mode: 'create' } | { mode: 'delete'; name: string };
const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Request failed.';

export default function ManagedResourceTab({ service, kind }: Props) {
  const config = RESOURCE_TABS[kind];
  const Icon = config.icon;
  const [rows, setRows] = useState<ManagedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState<Modal | null>(null);
  const [name, setName] = useState('');
  const [partitions, setPartitions] = useState('1');
  const [replication, setReplication] = useState('1');
  const [retention, setRetention] = useState('');
  const [cleanupPolicy, setCleanupPolicy] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    listManagedResources(service.id, kind, controller.signal)
      .then(data => { if (!controller.signal.aborted) setRows(data); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setRows([]);
          setError(errorMessage(cause));
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [service.id, kind, revision]);

  function refresh() {
    setLoading(true);
    setRevision(value => value + 1);
  }

  function open(next: Modal) {
    setName('');
    setPartitions('1');
    setReplication('1');
    setRetention('');
    setCleanupPolicy('');
    setActionError('');
    setNotice('');
    setModal(next);
  }

  const filtered = rows.filter(row => row.name.toLowerCase().includes(query.trim().toLowerCase()));
  const topicValuesValid = kind !== 'topics' || (
    validInteger(partitions, 1_000_000) && validInteger(replication, 100) &&
    (!retention || validInteger(retention, 2_147_483_647))
  );
  const canSubmit = !busy && modal !== null && (modal.mode === 'delete'
    ? name === modal.name
    : isValidCreateName(kind, name) && topicValuesValid && !rows.some(row => row.name === name));

  async function submit() {
    if (!canSubmit || !modal) return;
    setBusy(true);
    setActionError('');
    // Never automatically retry mutations. A timeout can occur after the provider accepts a change.
    try {
      if (modal.mode === 'delete') {
        await deleteManagedResource(service.id, kind, { name: modal.name, confirmName: name });
      } else {
        const body: ResourceCreateRequest = { name };
        if (kind === 'topics') {
          body.partitions = Number(partitions);
          body.replication = Number(replication);
          if (retention) body.retentionHours = Number(retention);
          if (cleanupPolicy) body.cleanupPolicy = cleanupPolicy;
        }
        await createManagedResource(service.id, kind, body);
      }
      setModal(null);
      setNotice('Aiven accepted the request. Refresh if the change is not visible yet.');
      refresh();
    } catch (cause) {
      // Close on uncertain failure and require a fresh list before another write.
      setModal(null);
      setActionError(errorMessage(cause) + ' Review the refreshed list before retrying.');
      refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="w-full min-w-0 space-y-3">
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        <Icon className={'size-5 shrink-0 ' + config.color} />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">{config.label}</h2>
          <p className="text-muted-foreground truncate text-xs" title={service.serviceName}>
            {service.serviceName} · {loading ? 'Loading…' : rows.length + ' resources'}
          </p>
        </div>
        <div className="relative w-48">
          <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
          <Input aria-label={'Search ' + config.label} value={query} onChange={event => setQuery(event.target.value)}
            placeholder={'Search ' + config.label.toLowerCase()} className="h-9 pl-8 text-xs" />
        </div>
        <Button variant="outline" size="sm" disabled={loading || busy} onClick={refresh}>
          <RefreshCw className={'size-4 text-blue-500 ' + (loading ? 'animate-spin' : '')} /> Refresh
        </Button>
        {kind !== 'indexes' && <Button size="sm" disabled={loading || busy || !!error} onClick={() => open({ mode: 'create' })}>
          <Plus className="size-4" /> Add {config.singular}
        </Button>}
      </div>
      {kind === 'indexes' && <p className="text-muted-foreground text-xs">Create new indexes in OpenSearch Dashboards or with the OpenSearch API. Existing indexes can be deleted here.</p>}
      {kind === 'users' && <p className="text-muted-foreground text-xs">Manage service users. Credentials, custom grants and ACLs remain in Aiven; no passwords are returned here.</p>}
      {(error || actionError) && <div role="alert" className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-600 dark:text-red-400">
        <TriangleAlert className="size-4 shrink-0" /> <span>{error || actionError}</span>
      </div>}
      {notice && <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-500/30 p-3 text-xs text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="size-4" />{notice}</div>}
      <div className="w-full overflow-x-auto rounded-md border">
        <table className="w-full min-w-max text-left text-xs">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr><th className="px-3 py-2 font-medium">Name</th>
              {config.columns.map(([key, label]) => <th key={key} className="whitespace-nowrap px-3 py-2 font-medium">{label}</th>)}
              <th className="px-3 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? <tr><td colSpan={config.columns.length + 2} className="p-8 text-center text-muted-foreground"><Loader2 className="mr-2 inline size-4 animate-spin" /> Loading {config.label.toLowerCase()}…</td></tr>
              : error ? <tr><td colSpan={config.columns.length + 2} className="p-8 text-center text-muted-foreground">Unable to load resources. Try Refresh.</td></tr>
              : filtered.length === 0 ? <tr><td colSpan={config.columns.length + 2} className="p-8 text-center text-muted-foreground">{query ? 'No matching resources.' : 'No resources found.'}</td></tr>
              : filtered.map(row => <tr key={row.name} className="hover:bg-muted/30">
                <td className="px-3 py-2 font-medium"><div className="flex max-w-xs items-center gap-2"><Icon className={'size-4 shrink-0 ' + config.color} /><span className="truncate" title={row.name}>{row.name}</span></div></td>
                {config.columns.map(([key]) => <td key={key} className="max-w-40 truncate whitespace-nowrap px-3 py-2" title={formatResourceValue(key, row.details[key])}>{formatResourceValue(key, row.details[key])}</td>)}
                <td className="px-3 py-1 text-right">
                  {row.deletable
                    ? <Button size="sm" variant="ghost" disabled={busy || loading} onClick={() => open({ mode: 'delete', name: row.name })}
                        className="text-red-600 hover:text-red-700 dark:text-red-400" title={'Delete ' + row.name}><Trash2 className="size-4" /> Delete</Button>
                    : <span className="inline-flex items-center gap-1 text-muted-foreground" title="System or protected resource"><ShieldCheck className="size-4 text-emerald-500" /> Protected</span>}
                </td>
              </tr>)}
          </tbody>
        </table>
      </div>

      <Dialog open={modal !== null} onOpenChange={value => { if (!value && !busy) setModal(null); }}>
        <DialogContent showCloseButton={!busy} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{modal?.mode === 'delete' ? 'Delete ' + config.singular : 'Add ' + config.singular}</DialogTitle>
            <DialogDescription>{modal?.mode === 'delete'
              ? 'This is a permanent provider-side operation and may interrupt applications or remove data. Verify the resource and type its exact name.'
              : 'Create a resource in ' + service.serviceName + ' using the registered Aiven account.'}</DialogDescription>
          </DialogHeader>
          <form className="space-y-3" onSubmit={event => { event.preventDefault(); void submit(); }}>
            {modal?.mode === 'delete' && <div className="break-all rounded-md border border-red-500/40 p-2 font-mono text-xs text-red-600 dark:text-red-400">{modal.name}</div>}
            <label className="block space-y-1 text-xs font-medium">
              <span>{modal?.mode === 'delete' ? 'Confirm exact name' : config.singular + ' name'}</span>
              <Input autoComplete="off" spellCheck={false} value={name} disabled={busy} onChange={event => setName(event.target.value)} required />
              {modal?.mode === 'create' && name !== '' && !isValidCreateName(kind, name) && <span className="block text-red-600 dark:text-red-400">Enter a supported, non-reserved resource name.</span>}
              {modal?.mode === 'create' && rows.some(row => row.name === name) && <span className="block text-red-600">This resource already exists.</span>}
            </label>
            {modal?.mode === 'create' && kind === 'topics' && <>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-xs font-medium">Partitions<Input type="number" min={1} max={1000000} required value={partitions} onChange={event => setPartitions(event.target.value)} disabled={busy} /></label>
                <label className="space-y-1 text-xs font-medium">Replication factor<Input type="number" min={1} max={100} required value={replication} onChange={event => setReplication(event.target.value)} disabled={busy} /></label>
              </div>
              <p className="text-muted-foreground text-xs">Select replication according to your service plan. One replica provides no replica redundancy.</p>
              <label className="block space-y-1 text-xs font-medium">Retention (hours, optional)<Input type="number" min={1} max={2147483647} placeholder="Provider default" value={retention} onChange={event => setRetention(event.target.value)} disabled={busy} /></label>
              <label className="block space-y-1 text-xs font-medium">Cleanup policy
                <select className="bg-background h-9 w-full rounded-md border px-2" value={cleanupPolicy} onChange={event => setCleanupPolicy(event.target.value)} disabled={busy}>
                  <option value="">Provider default</option><option value="delete">Delete</option><option value="compact">Compact</option>
                </select>
              </label>
            </>}
            {modal?.mode === 'create' && kind === 'users' && <p className="text-muted-foreground text-xs">Aiven generates credentials and applies its default permissions. Review access and retrieve credentials in the Aiven console.</p>}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" disabled={busy} onClick={() => setModal(null)}>Cancel</Button>
              <Button type="submit" variant={modal?.mode === 'delete' ? 'destructive' : 'default'} disabled={!canSubmit}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : modal?.mode === 'delete' ? <Trash2 className="size-4" /> : <Plus className="size-4" />}
                {modal?.mode === 'delete' ? 'Delete permanently' : 'Create'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
