import { useState } from 'react';
import { AlertCircle, ArrowUpRight, FileKey, Globe, KeyRound, LockKeyhole, Pencil, RefreshCw, Server, ShieldCheck, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetOrganizationsQuery } from '../../../organizations/services/organizationApi';
import type { Machine } from '../../types/machine.types';
import {
  useGetInstaboxMachineSecretsQuery, useGetInstaboxOrgSecretsQuery,
  selectMachineSecrets, refreshMachineSecrets, errorMessage,
} from '../../../secrets/secretsApi';
import type { Selection } from '../../../secrets/secretsApi';
import { proxySelection, directSelection } from '../../../secrets/secretUtils';
import MachineSecretSelections from '../../../secrets/MachineSecretSelections';

export default function MachineSecretsTab({ machine }: Readonly<{ machine: Machine }>) {
  const { currentData, isLoading, isFetching, error, refetch, fulfilledTimeStamp } =
    useGetInstaboxMachineSecretsQuery(machine.machineId, { refetchOnMountOrArgChange: true, refetchOnFocus: true });
  const orgId = currentData?.organizationId;
  const orgSecrets = useGetInstaboxOrgSecretsQuery(orgId ?? '', { skip: !orgId, refetchOnMountOrArgChange: true });
  const organizations = useGetOrganizationsQuery();
  const org = organizations.data?.find((o) => o.organizationId === orgId);
  const [editor, setEditor] = useState<'proxy' | 'direct' | null>(null);
  const [pushing, setPushing] = useState(false);
  const [pushError, setPushError] = useState('');
  const metadata = currentData?.metadata ?? {};
  const proxy = proxySelection(metadata);
  const direct = directSelection(metadata);
  const ready = Boolean(currentData) && !error && !isFetching && Boolean(orgSecrets.currentData) && !orgSecrets.error && !orgSecrets.isFetching;
  const running = machine.state?.toLowerCase() === 'running';

  async function push() {
    if (pushing) return;
    setPushing(true); setPushError('');
    try {
      await refreshMachineSecrets(machine.machineId);
      toast.success('Delivery refresh requested');
      void refetch();
    } catch (err) { setPushError(errorMessage(err)); }
    finally { setPushing(false); }
  }

  async function save(body: Selection) {
    await selectMachineSecrets(machine.machineId, body);
    toast.success('Secret selection saved');
    void refetch();
  }

  function sync() {
    void refetch();
    if (orgId) void orgSecrets.refetch();
  }

  return <div className="space-y-3 min-w-0">
    <div className="flex items-center justify-between flex-wrap gap-2">
      <div className="flex items-center gap-2">
        <ShieldCheck className="size-5 text-emerald-500" />
        <div><h2 className="font-semibold text-sm">Machine secrets</h2>
          <p className="text-xs text-muted-foreground">{fulfilledTimeStamp ? 'Synced ' + new Date(fulfilledTimeStamp).toLocaleString() : 'Not yet synced'} · Assigned from organization</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {org && <Button variant="outline" asChild><Link to={'/instabox/organizations/' + org.id + '?tab=secrets'}><ArrowUpRight /> Organization secrets</Link></Button>}
        <Button variant="outline" disabled={isFetching || orgSecrets.isFetching || pushing} onClick={sync}><RefreshCw className={(isFetching || orgSecrets.isFetching) ? 'animate-spin' : ''} /> Sync</Button>
        <Button disabled={!currentData || Boolean(error) || isFetching || !running || pushing} onClick={() => void push()}><Upload /> {pushing ? 'Refreshing…' : 'Refresh delivery'}</Button>
      </div>
    </div>
    {!running && <p className="text-xs text-muted-foreground"><Server className="inline size-3" /> Delivery refresh requires a running sandbox. You can still save its selections.</p>}
    {(error || orgSecrets.error || pushError) && <div role="alert" className="border-destructive/30 bg-destructive/5 text-destructive rounded-md border p-3 flex items-center gap-2 text-sm">
      <AlertCircle className="size-4 shrink-0" />{pushError || errorMessage(error ?? orgSecrets.error)}
    </div>}
    {isLoading && !currentData ? <div className="space-y-2"><Skeleton className="h-24 w-full" /><Skeleton className="h-40 w-full" /></div> :
      currentData && <>
        <div className="rounded-md border">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b px-3 py-2">
            <div className="flex items-center gap-2"><Globe className="size-4 text-blue-500" /><h3 className="text-sm font-semibold">Proxy secrets</h3>
              <Badge variant="outline">{proxy?.mode === 'all' ? 'All' : proxy?.mode === 'none' ? 'None' : proxy ? proxy.names.length + ' selected' : 'See status'}</Badge>
            </div>
            <Button size="sm" variant="outline" disabled={!ready || pushing} onClick={() => setEditor('proxy')}><Pencil /> Edit selection</Button>
          </div>
          <div className="p-3 flex flex-wrap gap-1.5">
            {proxy?.mode === 'all' ? <p className="text-xs text-muted-foreground">All current and future proxy secrets.</p> :
             proxy?.mode === 'none' ? <p className="text-xs text-muted-foreground">No proxy secrets selected.</p> :
             proxy ? proxy.names.map((name) => <Badge key={name} variant="secondary"><KeyRound className="size-3 text-amber-500" />{name}</Badge>) :
             <p className="text-xs text-muted-foreground">Selection format not recognized. See provider metadata below.</p>}
          </div>
        </div>
        <div className="rounded-md border">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b px-3 py-2">
            <div className="flex items-center gap-2"><LockKeyhole className="size-4 text-violet-500" /><h3 className="font-semibold text-sm">Direct references</h3>
              <Badge variant="outline">{direct ? direct.length + ' references' : 'See status'}</Badge>
            </div>
            <Button size="sm" variant="outline" disabled={!ready || pushing} onClick={() => setEditor('direct')}><Pencil /> Edit references</Button>
          </div>
          {direct?.length ? <div className="max-h-[36dvh] overflow-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead className="sticky top-0 bg-muted"><tr>{['Secret','Variable','Home-relative file'].map((name) => <th key={name} className="p-2 text-xs text-muted-foreground text-left font-medium">{name}</th>)}</tr></thead>
              <tbody className="divide-y">{direct.map((r,index) => <tr key={index} className="hover:bg-muted/40">
                <td className="px-3 py-2 font-mono text-xs break-all">{r.secret}</td>
                <td className="px-3 py-2 font-mono text-xs break-all">{r.env ?? '—'}</td>
                <td className="px-3 py-2 font-mono text-xs break-all">{r.file && <FileKey className="inline size-3 mr-1 text-violet-500" />}{r.file ?? '—'}</td>
              </tr>)}</tbody>
            </table>
          </div> : <p className="p-3 text-xs text-muted-foreground">{direct ? 'No direct references.' : 'Reference format not recognized. See provider metadata below.'}</p>}
        </div>
        <div className="rounded-md border">
          <div className="border-b flex items-center gap-2 px-3 py-2"><Server className="size-4 text-cyan-500" /><h3 className="font-semibold text-sm">Provider delivery status</h3></div>
          <pre className="max-h-[38dvh] overflow-auto p-3 text-xs font-mono whitespace-pre-wrap break-all">{JSON.stringify(metadata, null, 2)}</pre>
        </div>
        <p className="text-muted-foreground text-xs">Delivery acknowledgment and running process environments are separate. Restart applications that need updated direct values.</p>
      </>}
    {editor && currentData && orgSecrets.currentData && <MachineSecretSelections
      kind={editor} metadata={metadata} secrets={orgSecrets.currentData}
      onClose={() => setEditor(null)} onSave={save} />}
  </div>;
}
