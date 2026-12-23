import { AppJsonViewer } from '@/components/common/AppJsonViewer';
import { DetailIcon } from "../../shared/components/OracleDashboard";
import OracleTerminal from '../../workspace/OracleTerminal';
import OracleVmFiles from '../../workspace/OracleVmFiles';
import OracleDockerTab from '../../docker/OracleDockerTab';
import WorkspacePane from '../../workspace/WorkspacePane';
import SshAccess from '../../workspace/SshAccess';
import OracleMetrics from '../../workspace/OracleMetrics';
import { InstanceNetwork, OraclePorts } from '../../workspace/OracleNetwork';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  Server,
  RefreshCw,
  Cpu,
  MemoryStick,
  Globe2,
  Terminal,
  SquareTerminal,
  Container,
  FolderOpen,
  Folder,
  Copy,
} from 'lucide-react';

import { toast } from 'sonner';


import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

import {
  useGetOracleInstanceQuery,
  useGetOracleInstanceDetailsQuery,
  useSyncOracleInstanceMutation,
} from '../api/oracleInstanceApi';

import {
  formatDate,
  copyToClipboard,
  getErrorMessage,
} from '../../tenancies/utils/tenancy.utils';

import InstanceStatusBadge from '../components/InstanceStatusBadge';
import InstanceActions from '../components/InstanceActions';
import EditInstanceModal from '../components/EditInstanceModal';
import TerminateInstanceModal from '../components/TerminateInstanceModal';

export default function OracleInstanceDetailsPage() {
  const { tenancyId = '', instanceId = '' } = useParams<{
    tenancyId: string;
    instanceId: string;
  }>();

  const navigate = useNavigate();

  const [tab, setTab] = useState('overview');
  const dirty=useRef(false), busy=useRef(false);
  const onDirtyChange=useCallback((value:boolean)=>{dirty.current=value;},[]);
  const onBusyChange=useCallback((value:boolean)=>{busy.current=value;},[]);
  const canLeave=useCallback(()=>{
    if(busy.current){toast.info('Wait for the file operation to finish.');return false;}
    return !dirty.current||window.confirm('Discard unsaved file changes?');
  },[]);
  const changeTab=(next:string)=>{if(next!==tab&&canLeave())setTab(next);};
  useEffect(()=>{
    const guard=(e:BeforeUnloadEvent)=>{if(dirty.current||busy.current){e.preventDefault();e.returnValue='';}};
    window.addEventListener('beforeunload',guard);return()=>window.removeEventListener('beforeunload',guard);
  },[]);


  const [editOpen, setEditOpen] = useState(false);

  const [terminateOpen, setTerminateOpen] = useState(false);

  const args = { tenancyId, instanceId };

  const validParams = Boolean(tenancyId && instanceId);

  const {
    currentData: instance,
    isLoading,
    error,
    refetch,
  } = useGetOracleInstanceQuery(args, {
    skip: !validParams,
  });

  const detailsQuery = useGetOracleInstanceDetailsQuery(args, {
    skip: !validParams || tab !== 'raw',
  });

  const [sync, { isLoading: syncing }] = useSyncOracleInstanceMutation();

  async function handleSync() {
    try {
      await sync(args).unwrap();

      toast.success('Instance synchronized');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Synchronization failed'));
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full" />

        <Skeleton className="h-48 w-full" />

        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!instance || error) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => navigate('/oracle/instances')}>
          <ArrowLeft className="size-4" />
          Back
        </Button>

        <p className="text-destructive rounded-lg border p-3">
          {getErrorMessage(error, 'Instance not found')}
        </p>

        {validParams && <Button onClick={() => void refetch()}>Retry</Button>}
      </div>
    );
  }

  const mutable = ['RUNNING', 'STOPPED'].includes(instance.lifecycleState);

  return (
    <div className="oracle-density min-w-0 space-y-2">
      <Tabs value={tab} onValueChange={changeTab} className="gap-2">
        <header className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Button size="icon" variant="outline" className="size-8 shrink-0" title="Back to instances" aria-label="Back to instances" onClick={()=>{if(canLeave())navigate('/oracle/instances');}}><ArrowLeft className="size-4"/></Button>
              <div className="rounded-md bg-sky-500/10 p-2 text-sky-500"><Server className="size-5"/></div>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold leading-tight" title={instance.displayName}>{instance.displayName}</h1>
                <p className="text-xs text-muted-foreground">{instance.shape}</p>
              </div>
              <div className="flex min-w-0 flex-col gap-1 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <InstanceStatusBadge status={instance.lifecycleState}/>
                  <span className="flex items-center gap-1 rounded border px-1.5 py-0.5"><Cpu className="size-3 text-indigo-500"/>{instance.ocpus??'—'} OCPUs</span>
                  <span className="flex items-center gap-1 rounded border px-1.5 py-0.5"><MemoryStick className="size-3 text-emerald-500"/>{instance.memoryInGBs??'—'} GB</span>
                  <span className="flex items-center gap-1 rounded border px-1.5 py-0.5"><Globe2 className="size-3 text-blue-500"/>{instance.region}</span>
                  {instance.publicIp&&<button type="button" className="flex items-center gap-1 rounded border px-1.5 py-0.5" title="Copy public IP" onClick={()=>void copyToClipboard(instance.publicIp!,'Public IP')}>{instance.publicIp}<Copy className="size-3"/></button>}
                </div>
                <span className="text-[11px] text-muted-foreground">Last sync: {formatDate(instance.syncedAt)}</span>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1">
              <Button size="sm" variant="outline" disabled={syncing} onClick={()=>void handleSync()}><RefreshCw className={`size-4 ${syncing?'animate-spin':''}`}/>Sync</Button>
              <InstanceActions instance={instance} canAct={()=>{if(busy.current||dirty.current){toast.info('Close or save the current editor before changing instance state.');return false;}return true;}} onEdit={()=>{if(!busy.current&&!dirty.current)setEditOpen(true);else toast.info('Close or save the editor before editing the instance.');}} onTerminate={()=>{if(!busy.current&&!dirty.current)setTerminateOpen(true);else toast.info('Close the editor before terminating.');}} onOpenCompartment={()=>{if(canLeave())navigate(`/oracle/compartments/${encodeURIComponent(tenancyId)}/${encodeURIComponent(instance.compartmentId)}`);}} onCopyId={()=>void copyToClipboard(instance.instanceId,'Instance OCID')}/>
            </div>
          </div>
          <div className="overflow-x-auto">
            <TabsList variant="line" className="oracle-tabs !flex !w-full !min-w-max gap-0">
              <TabsTrigger className="flex-1 whitespace-nowrap" value="overview"><DetailIcon label="name"/>Overview</TabsTrigger>
              <TabsTrigger className="flex-1 whitespace-nowrap" value="terminal"><SquareTerminal className="size-4 text-indigo-500"/>Terminal</TabsTrigger>
              <TabsTrigger className="flex-1 whitespace-nowrap" value="files"><FolderOpen className="size-4 text-amber-500"/>Files</TabsTrigger>
              <TabsTrigger className="flex-1 whitespace-nowrap" value="docker"><Container className="size-4 text-sky-500"/>Docker</TabsTrigger>
              {([['ports','port','Ports'],['metrics','cpu','Metrics'],['hardware','processor','Hardware'],['network','network','Networking'],['access','authentication','Access'],['tags','description','Tags'],['raw','id','Raw JSON']] as const).map(([value,icon,label])=><TabsTrigger className="flex-1 whitespace-nowrap" key={value} value={value}><DetailIcon label={icon}/>{label}</TabsTrigger>)}
            </TabsList>
          </div>
        </header>
        <TabsContent className="min-w-0" value="terminal">{tab==='terminal'&&<WorkspacePane><OracleTerminal key={instanceId} tenancyId={tenancyId} instanceId={instanceId}/></WorkspacePane>}</TabsContent>
        <TabsContent className="min-w-0" value="files">{tab==='files'&&<WorkspacePane><OracleVmFiles key={instanceId} tenancyId={tenancyId} instanceId={instanceId} onDirtyChange={onDirtyChange} onBusyChange={onBusyChange} canChange={()=>{if(dirty.current||busy.current){toast.info('Close or save the editor before changing credentials.');return false;}return true;}}/></WorkspacePane>}</TabsContent>
        <TabsContent className="min-w-0" value="docker">{tab==='docker'&&<WorkspacePane><OracleDockerTab key={instanceId} tenancyId={tenancyId} instanceId={instanceId} instanceName={instance.displayName}/></WorkspacePane>}</TabsContent>
        <TabsContent value="ports">{tab === 'ports' && <OraclePorts tenancyId={tenancyId} instanceId={instanceId} publicIp={instance.publicIp} privateIp={instance.privateIp}/>}</TabsContent>
        <TabsContent value="metrics">{tab === 'metrics' && <OracleMetrics tenancyId={tenancyId} instanceId={instanceId}/>}</TabsContent>
        <TabsContent value="overview">
          <div className="grid gap-3 xl:grid-cols-2">
            <InfoCard title="Instance Information">
              <Detail label="Name" value={instance.displayName} />

              <Detail label="Instance OCID" value={instance.instanceId} />

              <Detail label="Lifecycle State" value={instance.lifecycleState} />

              <Detail
                label="Created At"
                value={formatDate(instance.instanceCreatedAt)}
              />

              <Detail
                label="Last Synchronized"
                value={formatDate(instance.syncedAt)}
              />
            </InfoCard>

            <InfoCard title="Placement">
              <Detail label="Region" value={instance.region} />

              <Detail
                label="Availability Domain"
                value={instance.availabilityDomain}
              />

              <Detail label="Fault Domain" value={instance.faultDomain} />

              <Detail label="Compartment OCID" value={instance.compartmentId} />

              <Button
                variant="outline"
                onClick={() =>
                  navigate(
                    `/oracle/compartments/${encodeURIComponent(tenancyId)}/${encodeURIComponent(instance.compartmentId)}`
                  )
                }
              >
                <Folder className="size-4" />
                Open Compartment
              </Button>
            </InfoCard>
          </div>
        </TabsContent>

        <TabsContent value="hardware">
          <InfoCard title="Compute Hardware">
            <Detail label="Shape" value={instance.shape} />

            <Detail label="Processor" value={instance.processorDescription} />

            <Detail label="OCPUs" value={String(instance.ocpus ?? '—')} />

            <Detail
              label="Memory"
              value={`${instance.memoryInGBs ?? '—'} GB`}
            />

            <Detail label="Image OCID" value={instance.imageId} />

            <Button disabled={!mutable} onClick={() => setEditOpen(true)}>
              Resize Instance
            </Button>
          </InfoCard>
        </TabsContent>

        <TabsContent value="network" className="space-y-3">
          {tab === 'network' && <InstanceNetwork tenancyId={tenancyId} instanceId={instanceId}/>}
          <InfoCard title="Network Interfaces">
            {!instance.networkDetailsAvailable && (
              <p
                className="rounded-lg bg-muted p-3 text-sm
                  text-amber-600"
              >
                Network details may be stale or unavailable. Synchronize to
                refresh.
              </p>
            )}

            <Detail label="Public IP" value={instance.publicIp} />

            <Detail label="Private IP" value={instance.privateIp} />

            <Detail label="Subnet OCID" value={instance.subnetId} />

            <Detail label="Primary VNIC OCID" value={instance.vnicId} />

            <pre className="bg-muted overflow-auto rounded-lg p-3 text-xs">
              {JSON.stringify(instance.vnics ?? [], null, 2)}
            </pre>
          </InfoCard>
        </TabsContent>

        <TabsContent value="access">
          <InfoCard title="SSH Access">
            <Terminal className="text-muted-foreground size-5" />

            <p className="text-muted-foreground text-sm">
              Use the private key corresponding to the SSH public key supplied
              during instance creation. Network connectivity and SSH rules must
              permit access.
            </p>

            {instance.publicIp && (
              <>
                <Detail
                  label="Ubuntu Image Example"
                  value={`ssh ubuntu@${instance.publicIp}`}
                />

                <Detail
                  label="Oracle Linux Image Example"
                  value={`ssh opc@${instance.publicIp}`}
                />
              </>
            )}

            <Button size="sm" variant="outline" onClick={()=>setTab('terminal')}>Open browser terminal</Button>
            {tab === 'access' && <SshAccess tenancyId={tenancyId} instanceId={instanceId}/>}
          </InfoCard>
        </TabsContent>

        <TabsContent value="tags">
          <InfoCard title="Instance Tags">
            <p className="text-sm font-medium">Free-form Tags</p>

            <pre className="bg-muted overflow-auto rounded-lg p-3 text-xs">
              {JSON.stringify(instance.freeformTags ?? {}, null, 2)}
            </pre>

            <p className="text-sm font-medium">Defined Tags</p>

            <pre className="bg-muted overflow-auto rounded-lg p-3 text-xs">
              {JSON.stringify(instance.definedTags ?? {}, null, 2)}
            </pre>
          </InfoCard>
        </TabsContent>

        <TabsContent value="raw">
          <InfoCard title="Stored Instance Metadata">
            {detailsQuery.isFetching ? (
              <Skeleton className="h-48 w-full" />
            ) : detailsQuery.isError ? (
              <p className="text-destructive">
                Unable to load instance metadata.
              </p>
            ) : (
              <AppJsonViewer data={detailsQuery.currentData ?? {}} title="Instance JSON" copyable />
            )}
          </InfoCard>
        </TabsContent>
      </Tabs>

      <EditInstanceModal
        instance={instance}
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      <TerminateInstanceModal
        instance={instance}
        open={terminateOpen}
        onOpenChange={setTerminateOpen}
      />
    </div>
  );
}

function InfoCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>

      <CardContent className="space-y-1">{children}</CardContent>
    </Card>
  );
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="oracle-detail-row">
      <p className="flex items-center gap-2 text-muted-foreground text-xs"><DetailIcon label={label}/>{label}</p>

      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 text-sm font-medium break-all">
          {value || '—'}
        </p>

        {value && (
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={() => void copyToClipboard(value, label)}
          >
            <Copy className="size-3" />
          </Button>
        )}
      </div>
    </div>
  );
}
