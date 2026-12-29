import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertTriangle, Container, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { MachineParentLink } from '../../components/ParentReference';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGetMachinesQuery } from '../../machines/services/machineApi';
import { useExecuteDockerManagementMutation } from '../services/dockerApi';
import { readDockerManagement } from '../services/dockerReadApi';
import { getDockerError } from '../utils/docker.utils';
import type {
  DockerFleet, DockerManagementAction, DockerManagementBody,
  DockerManagementTarget, DockerManagementResult,
} from '../types/docker.types';

const READ_ACTIONS = new Set<DockerManagementAction>(['inspect', 'logs', 'stats', 'top', 'overview', 'usage']);
const TITLES: Record<DockerManagementAction, string> = {
  inspect: 'Inspect Resource', workspace: 'Resource Details', files: 'Files', logs: 'Container Logs', terminal: 'Container Terminal', stats: 'Container Statistics', top: 'Container Processes',
  overview: 'Docker Engine', usage: 'Docker Disk Usage', start: 'Start Container', stop: 'Stop Container',
  restart: 'Restart Container', pause: 'Pause Container', unpause: 'Resume Container', kill: 'Kill Container',
  rename: 'Rename Container', update: 'Edit Runtime Limits', delete: 'Delete Resource', tag: 'Add Image Tag',
  untag: 'Remove Image Tag', connect: 'Connect Container', disconnect: 'Disconnect Container',
  create: 'Create Resource', pull: 'Pull Image',
};
const SINGULAR = { containers: 'Container', images: 'Image', networks: 'Network', volumes: 'Volume', engine: 'Engine' };
const RESTART_POLICIES = ['no', 'always', 'unless-stopped', 'on-failure'];

function Field({ label, value, onChange, placeholder, type = 'text', disabled }: Readonly<{
  label: string; value: string; onChange: (value: string) => void;
  placeholder?: string; type?: string; disabled?: boolean;
}>) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-medium">
      {label}
      <Input aria-label={label} value={value} type={type} disabled={disabled} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function numeric(value: string, label: string): number | undefined {
  if (!value.trim()) return undefined;
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw new Error(`${label} must be a non-negative integer.`);
  return Number(value);
}

export default function DockerManagementDialog({ target, fixedMachineId, initialMachineId, fleet, onClose }: Readonly<{
  target: DockerManagementTarget; fixedMachineId?: string; initialMachineId?: string;
  fleet: DockerFleet; onClose: () => void;
}>) {
  const { action, kind } = target;
  const readOnly = READ_ACTIONS.has(action);
  const isCreate = action === 'create';
  const fixed = target.resourceId ? target.machineId : fixedMachineId;
  const [machineId, setMachineId] = useState(fixed ?? initialMachineId ?? '');
  const [name, setName] = useState(action === 'rename' ? target.name ?? '' : '');
  const [repository, setRepository] = useState((action === 'untag' || action === 'tag') && target.repository !== '<none>' ? target.repository ?? '' : '');
  const [tag, setTag] = useState(action === 'untag' && target.tag !== '<none>' ? target.tag ?? 'latest' : 'latest');
  const [image, setImage] = useState('');
  const [restartPolicy, setRestartPolicy] = useState(isCreate ? 'no' : '');
  const [memory, setMemory] = useState('');
  const [cpu, setCpu] = useState('');
  const [hostPort, setHostPort] = useState('');
  const [containerPort, setContainerPort] = useState('');
  const [network, setNetwork] = useState('');
  const [volume, setVolume] = useState('');
  const [mountPath, setMountPath] = useState('');
  const [containerId, setContainerId] = useState('');
  const [internal, setInternal] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [data, setData] = useState<DockerManagementResult | null>(null);
  const [loadingRead, setLoadingRead] = useState(false);
  const [reload, setReload] = useState(0);
  const [execute, { isLoading }] = useExecuteDockerManagementMutation();
  const inventory = useGetMachinesQuery(undefined, { skip: Boolean(fixed), refetchOnMountOrArgChange: true });
  const machines = useMemo(() => {
    const rows = Array.isArray(inventory.currentData) ? inventory.currentData : [];
    return Array.from(new Map(rows.filter((row) => row.machineId).map((row) => [row.machineId, row] as const)).values())
      .sort((a, b) => (a.name || a.machineId).localeCompare(b.name || b.machineId));
  }, [inventory.currentData]);
  const validMachine = Boolean(machineId) && (fixed ? fixed === machineId : machines.some((row) => row.machineId === machineId));
  const sameVmContainers = useMemo(() => fleet.containers.filter((row) => row.machineId === machineId && row.containerId), [fleet.containers, machineId]);
  const busy = isLoading || loadingRead;
  const destructive = ['delete', 'untag', 'kill', 'disconnect'].includes(action);
  const title = isCreate ? `Create ${SINGULAR[kind]}` : action === 'delete' ? `Delete ${SINGULAR[kind]}` : TITLES[action];
  const machineName = target.machineName || machines.find((m) => m.machineId === machineId)?.name;
  const resourceId = target.resourceId;

  useEffect(() => {
    if (!readOnly || !validMachine) return;
    const controller = new AbortController();
    setLoadingRead(true);
    setErrorText('');
    setData(null);
    readDockerManagement({ machineId, kind, action, body: { resourceId } }, controller.signal)
      .then((result) => { if (!controller.signal.aborted) setData(result); })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setErrorText(getDockerError(failure, 'Failed to load Docker information.'));
      })
      .finally(() => { if (!controller.signal.aborted) setLoadingRead(false); });
    return () => controller.abort();
  }, [readOnly, validMachine, machineId, kind, action, resourceId, reload]);

  function close() {
    // Reads can be cancelled by closing, but let a submitted write finish.
    if (!isLoading) onClose();
  }

  function selectMachine(value: string) {
    setMachineId(value);
    setContainerId('');
    setImage('');
    setNetwork('');
    setVolume('');
    setData(null);
    setErrorText('');
    setLoadingRead(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || readOnly || !validMachine) return;
    try {
      const body: DockerManagementBody = { resourceId, confirmed: true };
      if (action === 'rename' || isCreate) {
        if (!name.trim()) throw new Error('Name is required.');
        body.name = name.trim();
      }
      if (['tag', 'untag', 'pull'].includes(action)) {
        if (!repository.trim()) throw new Error('Image repository is required.');
        body.repository = repository.trim();
        body.tag = tag.trim() || 'latest';
      }
      if (action === 'connect' || action === 'disconnect') {
        if (!containerId) throw new Error('Select a container on this VM.');
        body.containerId = containerId;
      }
      if (action === 'update') {
        body.restartPolicy = restartPolicy || undefined;
        body.memoryMiB = numeric(memory, 'Memory');
        body.cpuMillicores = numeric(cpu, 'CPU');
        if (!body.restartPolicy && body.memoryMiB === undefined && body.cpuMillicores === undefined) {
          throw new Error('Enter at least one runtime setting.');
        }
      }
      if (isCreate && kind === 'networks') body.internal = internal;
      if (isCreate && kind === 'containers') {
        if (!image.trim()) throw new Error('An existing local image is required.');
        body.image = image.trim();
        body.restartPolicy = restartPolicy;
        body.hostPort = numeric(hostPort, 'Host port');
        body.containerPort = numeric(containerPort, 'Container port');
        if ((body.hostPort === undefined) !== (body.containerPort === undefined)) throw new Error('Provide both ports or leave both blank.');
        body.network = network.trim() || undefined;
        body.volume = volume.trim() || undefined;
        body.mountPath = mountPath.trim() || undefined;
        if (Boolean(body.volume) !== Boolean(body.mountPath)) throw new Error('Provide both volume name and mount path.');
      }
      setErrorText('');
      const result = await execute({ machineId, kind, action, body }).unwrap();
      if (result.syncStatus?.state === 'SYNCED') {
        toast.success(`${title} completed.`);
      } else {
        toast.warning('Docker operation completed, but inventory sync did not finish. Use Sync Now before retrying.');
      }
      onClose();
    } catch (failure) {
      const message = getDockerError(failure, 'Docker operation failed.');
      setErrorText(message);
      toast.error(message);
    }
  }

  const logs = action === 'logs' && data?.data && typeof data.data === 'object' &&
    'logs' in data.data && typeof data.data.logs === 'string' ? data.data.logs : null;
  const display = data ? (logs !== null ? logs || 'No log output.' : JSON.stringify(data.data, null, 2)) : '';
  const info = action === 'delete'
    ? kind === 'volumes' ? 'Permanently remove this volume and its stored data. Docker refuses if it is in use.'
    : kind === 'containers' ? 'Remove this container and its writable layer. Stop it first. Named and anonymous volumes are retained.'
    : kind === 'images' ? 'Remove this image without forcing removal or pruning parent layers. Untag first if Docker reports multiple references.'
    : 'Remove this Docker network. Disconnect attached containers first.'
    : action === 'untag' ? 'Remove the selected tag. If this is the final reference, Docker may remove the image.'
    : action === 'disconnect' ? 'Disconnecting the container can interrupt network access.'
    : action === 'kill' ? 'Immediately terminate container processes; unsaved state may be lost.'
    : action === 'stop' || action === 'restart' || action === 'pause' ? 'This may interrupt the service running inside the container.'
    : action === 'pull' ? 'Pull from a registry using the Docker daemon. Public images only; large pulls can time out.'
    : action === 'update' ? 'Blank settings are unchanged. Docker controls which updates are supported by the current container.'
    : isCreate && kind === 'containers' ? 'Create a stopped container from an existing local image. Start it after creation.'
    : readOnly ? 'Read current information from the selected VM.'
    : 'Apply the selected operation to the Docker Engine on this VM.';

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className={readOnly ? 'sm:max-w-4xl max-h-[90dvh] overflow-y-auto' : 'sm:max-w-lg max-h-[90dvh] overflow-y-auto'}
        showCloseButton={!isLoading}
        onEscapeKeyDown={(event) => { if (isLoading) event.preventDefault(); }}
        onInteractOutside={(event) => { if (isLoading) event.preventDefault(); }}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {destructive ? <Trash2 className="size-5 text-destructive" /> : <Container className="size-5 text-primary" />}{title}
          </DialogTitle>
          <DialogDescription>{info}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-3">
          {fixed ? (
            <div className="bg-muted/30 rounded-md border p-3 text-xs">
              <MachineParentLink name={machineName} id={machineId} disabled={busy}
                beforeNavigate={() => { if (!window.confirm('Leave this Docker action?')) return false; close(); return true; }} />
              {target.label && <p className="mt-2 break-all font-medium">{target.label}</p>}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="docker-target-machine">Machine</Label>
              <Select value={machineId} onValueChange={selectMachine} disabled={isLoading || inventory.isLoading}>
                <SelectTrigger id="docker-target-machine" className="w-full">
                  <SelectValue placeholder={inventory.isLoading ? 'Loading VMs...' : 'Select VM'} />
                </SelectTrigger>
                <SelectContent position="popper" className="max-h-60">
                  {machines.map((m) => <SelectItem key={m.machineId} value={m.machineId}>{m.name || m.machineId} · {m.state || 'unknown'} · …{m.machineId.slice(-6)}</SelectItem>)}
                </SelectContent>
              </Select>
              {machineId && <MachineParentLink name={machineName} id={machineId} disabled={busy}
                beforeNavigate={() => { if (!window.confirm('Leave this Docker action?')) return false; close(); return true; }} />}
              {inventory.isError && <Button size="sm" type="button" variant="outline" onClick={() => void inventory.refetch()}>Retry VM list</Button>}
              {!inventory.isFetching && !inventory.isError && machines.length === 0 && <p className="text-xs text-muted-foreground">No registered VMs. Sync an organization first.</p>}
            </div>
          )}

          {errorText && <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">{errorText}</div>}

          {readOnly ? (
            <>
              {action === 'logs' && <p className="text-xs text-amber-600 dark:text-amber-400">Last 200 lines. Logs may contain sensitive application data.</p>}
              {loadingRead && <div className="flex h-36 items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Loading from VM...</div>}
              {data && !loadingRead && <pre className="max-h-[55dvh] min-h-24 overflow-auto rounded-md border bg-muted/30 p-3 text-xs whitespace-pre-wrap break-all">{display}</pre>}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={close}>Close</Button>
                <Button type="button" disabled={!validMachine || loadingRead} onClick={() => setReload((v) => v + 1)}><RefreshCw className="size-4" />Refresh</Button>
              </DialogFooter>
            </>
          ) : (
            <>
              {(isCreate || action === 'rename') && <Field label="Name" value={name} onChange={setName} disabled={isLoading} placeholder={kind === 'containers' ? 'web-server' : kind === 'volumes' ? 'app-data' : 'app-network'} />}
              {['tag', 'untag', 'pull'].includes(action) && <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
                <Field label="Repository" value={repository} onChange={setRepository} disabled={isLoading} placeholder="nginx" />
                <Field label="Tag" value={tag} onChange={setTag} disabled={isLoading} placeholder="latest" />
              </div>}
              {(action === 'connect' || action === 'disconnect') && <div className="space-y-1.5">
                <Label htmlFor="docker-target-container">Container on this VM</Label>
                <Select value={containerId} onValueChange={setContainerId} disabled={isLoading || !sameVmContainers.length}>
                  <SelectTrigger id="docker-target-container" className="w-full"><SelectValue placeholder="Select container" /></SelectTrigger>
                  <SelectContent position="popper" className="max-h-60">
                    {sameVmContainers.map((c) => <SelectItem key={c.containerId} value={c.containerId!}>{c.containerName || c.containerId!.slice(0, 12)} · {c.state || 'unknown'}</SelectItem>)}
                  </SelectContent>
                </Select>
                {!sameVmContainers.length && <p className="text-xs text-muted-foreground">No synchronized containers on this VM. Sync Docker inventory first.</p>}
              </div>}
              {isCreate && kind === 'networks' && <div className="flex items-center justify-between rounded-md border p-3">
                <div><Label htmlFor="docker-net-internal">Internal network</Label><p className="mt-1 text-xs text-muted-foreground">Isolate this bridge network from external access.</p></div>
                <Switch id="docker-net-internal" checked={internal} onCheckedChange={setInternal} disabled={isLoading} />
              </div>}
              {isCreate && kind === 'volumes' && <p className="text-xs text-muted-foreground">Driver: local. Volume data persists independently of containers.</p>}
              {isCreate && kind === 'containers' && <>
                <Field label="Local image" value={image} onChange={setImage} disabled={isLoading} placeholder="nginx:latest" />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Host port (optional)" value={hostPort} onChange={setHostPort} disabled={isLoading} type="number" placeholder="8080" />
                  <Field label="Container port" value={containerPort} onChange={setContainerPort} disabled={isLoading} type="number" placeholder="80" />
                </div>
                <p className="text-[11px] text-muted-foreground">Port mapping binds to 127.0.0.1 on the VM, not all interfaces.</p>
                <Field label="Existing network (optional)" value={network} onChange={setNetwork} disabled={isLoading} placeholder="app-network" />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Existing volume (optional)" value={volume} onChange={setVolume} disabled={isLoading} placeholder="app-data" />
                  <Field label="Mount path" value={mountPath} onChange={setMountPath} disabled={isLoading} placeholder="/data" />
                </div>
              </>}
              {(action === 'update' || (isCreate && kind === 'containers')) && <div className="space-y-1.5">
                <Label htmlFor="docker-restart-policy">Restart policy</Label>
                <Select value={restartPolicy || 'unchanged'} onValueChange={(value) => setRestartPolicy(value === 'unchanged' ? '' : value)} disabled={isLoading}>
                  <SelectTrigger id="docker-restart-policy" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {action === 'update' && <SelectItem value="unchanged">Keep current</SelectItem>}
                    {RESTART_POLICIES.map((policy) => <SelectItem key={policy} value={policy}>{policy}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>}
              {action === 'update' && <div className="grid grid-cols-2 gap-3">
                <Field label="Memory (MiB)" value={memory} onChange={setMemory} disabled={isLoading} type="number" placeholder="Unchanged" />
                <Field label="CPU (millicores)" value={cpu} onChange={setCpu} disabled={isLoading} type="number" placeholder="Unchanged" />
                <p className="col-span-2 text-xs text-muted-foreground">1000 millicores = 1 CPU. 0 requests unlimited; blank keeps the setting unchanged.</p>
              </div>}
              {destructive && <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"><AlertTriangle className="size-4 shrink-0" />{info}</div>}
              <DialogFooter>
                <Button type="button" variant="outline" disabled={isLoading} onClick={close}>Cancel</Button>
                <Button type="submit" variant={destructive ? 'destructive' : 'default'} disabled={isLoading || !validMachine}>
                  {isLoading && <Loader2 className="size-4 animate-spin" />}
                  {isLoading ? 'Working...' : title}
                </Button>
              </DialogFooter>
            </>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
