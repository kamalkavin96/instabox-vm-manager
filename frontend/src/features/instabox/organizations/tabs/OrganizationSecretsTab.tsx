import { useMemo, useState } from 'react';
import { AlertCircle, Globe, KeyRound, LockKeyhole, Plus, RefreshCw, RotateCw, Search, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { OrganizationTabProps } from '../types/organizationWorkspace.types';
import { useGetInstaboxOrgSecretsQuery, removeSecret, errorMessage } from '../../secrets/secretsApi';
import type { SecretMetadata } from '../../secrets/secretsApi';
import { dateText } from '../../secrets/secretUtils';
import SecretEditor from '../../secrets/SecretEditor';

type Editor = { mode: 'create' | 'import' | 'rotate'; secret?: SecretMetadata };

export default function OrganizationSecretsTab({ organization }: Readonly<OrganizationTabProps>) {
  const orgId = organization.organizationId;
  const { currentData, isLoading, isFetching, error, refetch, fulfilledTimeStamp } =
    useGetInstaboxOrgSecretsQuery(orgId, { refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const rows = currentData ?? [];
  const [search, setSearch] = useState('');
  const [delivery, setDelivery] = useState('all');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deleting, setDeleting] = useState<SecretMetadata | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();
    return (currentData ?? []).filter((r) => (delivery === 'all' || r.delivery === delivery) &&
      (r.name.toLowerCase().includes(term) || r.hosts.some((h) => h.toLowerCase().includes(term))));
  }, [currentData, search, delivery]);

  async function confirmDelete() {
    if (!deleting || confirmation !== deleting.name || busy) return;
    setBusy(true); setDeleteError('');
    try {
      await removeSecret(orgId, deleting.name);
      toast.success('Secret deleted');
      setDeleting(null);
      void refetch();
    } catch (err) { setDeleteError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  const ready = Boolean(currentData) && !error;
  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <ShieldCheck className="size-5 text-emerald-500 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold">Organization secrets</h2>
            <p className="text-xs text-muted-foreground">Values are write-only · {fulfilledTimeStamp ? 'Synced ' + new Date(fulfilledTimeStamp).toLocaleString() : 'Not yet synced'}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>
            <RefreshCw className={isFetching ? 'animate-spin' : ''} /> {isFetching ? 'Syncing' : 'Sync'}
          </Button>
          <Button variant="outline" disabled={!ready || isFetching} onClick={() => setEditor({ mode: 'import' })}><Upload /> Import</Button>
          <Button disabled={!ready || isFetching} onClick={() => setEditor({ mode: 'create' })}><Plus /> Add secret</Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline"><KeyRound className="size-3 text-amber-500" /> {rows.length} total</Badge>
        <Badge variant="outline"><Globe className="size-3 text-blue-500" /> {rows.filter((r) => r.delivery === 'proxy').length} Proxy</Badge>
        <Badge variant="outline"><LockKeyhole className="size-3 text-violet-500" /> {rows.filter((r) => r.delivery === 'env').length} Direct</Badge>
      </div>
      {error && <div role="alert" className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
        <AlertCircle className="mt-0.5 size-4 shrink-0" /><span>{errorMessage(error)}</span>
      </div>}
      <div className="rounded-md border">
        <div className="flex items-center flex-wrap gap-2 border-b p-2">
          <div className="relative min-w-44 flex-1">
            <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
            <Input className="pl-8" placeholder="Search name or host" aria-label="Search secrets" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select aria-label="Filter delivery" value={delivery} onChange={(e) => setDelivery(e.target.value)}
            className="border-input bg-background h-9 rounded-md border px-2 text-sm">
            <option value="all">All delivery</option><option value="proxy">Proxy</option><option value="env">Direct</option>
          </select>
        </div>
        {isLoading && !currentData ? <div className="p-3 space-y-2">{[0,1,2].map((n) => <Skeleton key={n} className="h-10 w-full" />)}</div> :
          <div className="max-h-[60dvh] overflow-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-muted sticky top-0 text-xs text-muted-foreground text-left">
                <tr>{['Name','Delivery','Allowed hosts','Version','Size','Updated','Actions'].map((c) => <th key={c} className="px-3 py-2 whitespace-nowrap font-medium">{c}</th>)}</tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((row) => <tr key={row.name} className="hover:bg-muted/40">
                  <td className="px-3 py-2 min-w-36"><div className="flex items-center gap-2"><KeyRound className="size-4 shrink-0 text-amber-500" /><span className="font-mono text-xs break-all">{row.name}</span></div></td>
                  <td className="px-3 py-2 whitespace-nowrap"><Badge variant="outline">{row.delivery === 'proxy' ? <><Globe className="size-3 text-blue-500" /> Proxy</> : row.delivery === 'env' ? <><LockKeyhole className="size-3 text-violet-500" /> Direct</> : row.delivery ?? 'Unknown'}</Badge></td>
                  <td className="px-3 py-2 max-w-64"><div className="flex flex-wrap gap-1">{row.hosts.length ? row.hosts.map((host) => <Badge key={host} variant="secondary" className="max-w-full truncate" title={host}>{host === '*' ? 'All hosts' : host}</Badge>) : '—'}</div></td>
                  <td className="px-3 py-2 tabular-nums">{row.version ?? '—'}</td>
                  <td className="px-3 py-2 whitespace-nowrap tabular-nums">{row.size == null ? '—' : row.size.toLocaleString() + ' B'}</td>
                  <td className="px-3 py-2 text-xs whitespace-nowrap">{dateText(row.updatedAt ?? row.createdAt)}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1 whitespace-nowrap">
                      <Button variant="ghost" size="sm" disabled={!ready || isFetching} onClick={() => setEditor({ mode: 'rotate', secret: row })}><RotateCw className="text-blue-500" /> Rotate</Button>
                      <Button variant="ghost" size="icon-sm" className="text-destructive" title="Delete secret" aria-label={'Delete ' + row.name} disabled={!ready || isFetching}
                        onClick={() => { setDeleting(row); setConfirmation(''); setDeleteError(''); }}><Trash2 /></Button>
                    </div>
                  </td>
                </tr>)}
                {filtered.length === 0 && <tr><td colSpan={7} className="py-12 text-center text-muted-foreground">{error ? 'Secret list unavailable' : rows.length ? 'No matching secrets' : 'No secrets configured'}</td></tr>}
              </tbody>
            </table>
          </div>}
        <div className="border-t px-3 py-2 text-xs text-muted-foreground">{filtered.length} of {rows.length} secrets</div>
      </div>
      <p className="text-muted-foreground text-xs">Managing secret values requires the workspace administrator key. Use a machine’s Secrets tab to assign credentials.</p>
      {editor && <SecretEditor orgId={orgId} records={rows} mode={editor.mode} secret={editor.secret}
        onClose={() => setEditor(null)} onSaved={() => { void refetch(); }} />}
      {deleting && <Dialog open onOpenChange={(open) => { if (!open && !busy) setDeleting(null); }}>
        <DialogContent showCloseButton={!busy}>
          <DialogHeader>
            <DialogTitle>Delete {deleting.name}?</DialogTitle>
            <DialogDescription>Deletes the remote credential and its explicit machine grants. Direct values already copied by processes may persist. Rotate credentials at their service if necessary.</DialogDescription>
          </DialogHeader>
          <Input value={confirmation} onChange={(e) => setConfirmation(e.target.value)} placeholder={deleting.name} aria-label="Type the secret name to confirm" disabled={busy} />
          {deleteError && <p role="alert" className="text-destructive text-sm">{deleteError}</p>}
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="destructive" disabled={busy || confirmation !== deleting.name} onClick={() => void confirmDelete()}><Trash2 /> {busy ? 'Deleting…' : 'Delete'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>}
    </div>
  );
}
