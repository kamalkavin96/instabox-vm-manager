import ManagerAlias from '../../shared/ManagerAlias';
import { RepositoryFiles } from '../../repositories/pages/HuggingFaceRepositoryDetailsPage';
import ResourceActions from '../../shared/ResourceActions';
import WorkspaceTabs from '../../shared/WorkspaceTabs';
import HfJsonViewer from '../../shared/HfJsonViewer';
import SpaceBucketFiles from '../components/SpaceBucketFiles';
import SpaceTerminalTab from '../components/SpaceTerminalTab';
import SpaceEnvironmentTab from '../components/SpaceEnvironmentTab';
import SpaceLogsTab from '../components/SpaceLogsTab';
import { getSpaceAppUrl } from '../utils/spaceAppUrl';
import { useState, type ReactNode } from 'react';

import { useNavigate, useParams } from 'react-router-dom';

import { skipToken } from '@reduxjs/toolkit/query';

import {
  Activity, Clock,
  LayoutDashboard, FolderGit2, FolderOpen, FileJson, Terminal as TerminalIcon,
  ArrowLeft,
  ExternalLink,
  Box,
  Cpu,
  Database,
  Globe,
  Heart,
  Layers,
  Loader2,
  Lock,
  KeyRound, ScrollText,
  RefreshCw,
} from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

import { Tabs, TabsContent } from '@/components/ui/tabs';

import SpaceStatusBadge from '../components/SpaceStatusBadge';

import {
  useGetHuggingFaceSpaceQuery,
  useSyncHuggingFaceSpaceMutation,
  useGetHuggingFaceSpaceApplicationUrlQuery,
  useGetHuggingFaceSpaceMetadataQuery,
  useGetHuggingFaceSpaceRuntimeQuery,
} from '../api/huggingFaceSpaceApi';

import type {
  HuggingFaceSpaceIdentifier,
} from '../types/space.types';

// Reusable information field

interface DetailItemProps {
  label: string;
  value: ReactNode;
}

function DetailItem({ label, value }: DetailItemProps) {
  return (
    <div className="space-y-1.5">
      <p className="text-muted-foreground text-xs font-medium">{label}</p>

      <div className="text-sm font-medium break-words">
        {value ?? 'Not available'}
      </div>
    </div>
  );
}

// Reusable section

interface DetailSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

function DetailSection({ title, description, children }: DetailSectionProps) {
  return (
    <div className="bg-card rounded-xl border">
      <div className="border-b p-5">
        <h3 className="font-semibold">{title}</h3>

        {description && (
          <p className="text-muted-foreground mt-1 text-sm">{description}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-2 xl:grid-cols-3">
        {children}
      </div>
    </div>
  );
}

// Formatting utilities

const formatDate = (value: string | null) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString() : 'Not available';
};

const formatBoolean = (value: boolean | null) =>
  value == null ? 'Unknown' : value ? 'Yes' : 'No';

const formatBytes = (bytes: number | null): string => {
  if (bytes == null) return 'Not available';
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];

  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
};

const formatSleepTime = (seconds: number | null) => {
  if (seconds == null) return 'Not available';
  if (seconds === -1) return 'Never sleep';

  if (seconds >= 3600) {
    return `${seconds / 3600} hours`;
  }

  if (seconds >= 60) {
    return `${seconds / 60} minutes`;
  }

  return `${seconds} seconds`;
};

// Main page

export default function HuggingFaceSpaceDetailsPage() {
  const navigate = useNavigate();

  const { accountId, owner, spaceName } = useParams<{
    accountId: string;
    owner: string;
    spaceName: string;
  }>();

  const [activeTab, setActiveTab] = useState('overview');
  const [visited, setVisited] = useState<string[]>([]);
  const changeTab = (tab:string) => {
    setActiveTab(tab);
    if (tab==='terminal'||tab==='file-manager'||tab==='logs') setVisited(old=>old.includes(tab)?old:[...old,tab]);
  };

  const identifier: HuggingFaceSpaceIdentifier | null =
    accountId && owner && spaceName
      ? {
          accountId,
          owner,
          spaceName,
        }
      : null;

  // Get Space details

  const {
    currentData: space,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetHuggingFaceSpaceQuery(identifier ?? skipToken);

  // Resolve the actual application URL when opening this page and after synchronization.
  const applicationQuery = useGetHuggingFaceSpaceApplicationUrlQuery(
    identifier ?? skipToken,
    { refetchOnMountOrArgChange: true }
  );

  // Fetch metadata only when its tab is selected

  const metadataQuery = useGetHuggingFaceSpaceMetadataQuery(
    identifier && activeTab === 'space-json' ? identifier : skipToken
  );

  const runtimeQuery = useGetHuggingFaceSpaceRuntimeQuery(
    identifier && activeTab === 'runtime-json' ? identifier : skipToken
  );

  // Individual Space synchronization

  const [syncSpace, { isLoading: isSyncing }] =
    useSyncHuggingFaceSpaceMutation();

  const handleSyncSpace = async () => {
    if (!identifier || isSyncing) return;

    try {
      const updatedSpace = await syncSpace(identifier).unwrap();

      toast.success(`${updatedSpace.spaceName} synchronized successfully`);
    } catch {
      toast.error('Unable to synchronize Space from Hugging Face');
    }
  };

  const handleBack = () => {
    navigate('/huggingface/spaces');
  };

  const handleRefresh = () => {
    refetch();
    if (identifier) void applicationQuery.refetch();

    if (activeTab === 'space-json') {
      metadataQuery.refetch();
    }

    if (activeTab === 'runtime-json') {
      runtimeQuery.refetch();
    }
  };

  // Loading state

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full rounded-lg" />

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-24 rounded-xl" />
          ))}
        </div>

        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  // Error state

  if (!space || !identifier) {
    return (
      <div className="space-y-4 rounded-xl border p-10 text-center">
        <h2 className="text-lg font-semibold">Space not found</h2>

        <p className="text-muted-foreground text-sm">
          Unable to retrieve the requested Space.
        </p>

        <Button variant="outline" onClick={handleBack}>
          <ArrowLeft className="size-4" />
          Back to Spaces
        </Button>
      </div>
    );
  }

  // Use currentData (not data) so changing Space cannot display the previous Space's URL.
  // Only fall back to provider metadata saved during sync on a failed live request.
  const liveApplication = applicationQuery.currentData;
  const appUrl = liveApplication
    ? getSpaceAppUrl(liveApplication.host)
    : applicationQuery.isError ? getSpaceAppUrl(space.host) : null;
  const applicationLoading = applicationQuery.isFetching && !liveApplication;
  const applicationStale = applicationQuery.isError && !!appUrl;

  // Resource cards

  const resourceCards = [
    {
      label: 'Current Hardware',
      value: space.currentHardware || 'N/A',
      icon: Cpu,
      color: 'text-blue-500',
      background: 'bg-blue-500/10',
    },
    {
      label: 'Repository Storage',
      value: formatBytes(space.usedStorage),
      icon: Database,
      color: 'text-violet-500',
      background: 'bg-violet-500/10',
    },
    {
      label: 'Replicas',
      value: `${space.currentReplicas ?? 'N/A'} / ${space.requestedReplicas ?? 'N/A'}`,
      icon: Layers,
      color: 'text-emerald-500',
      background: 'bg-emerald-500/10',
    },
    {
      label: 'Likes',
      value: space.likes ?? 'N/A',
      icon: Heart,
      color: 'text-red-500',
      background: 'bg-red-500/10',
    },
  ];

  return (
    <div className="w-full min-w-0 space-y-4">
      {/* Page Header */}

      <header className="min-w-0 rounded-lg border bg-card">
        <div data-slot="space-detail-title-row" className="min-w-0 overflow-x-auto overscroll-x-contain px-3 py-2">
          <div className="flex min-w-max flex-nowrap items-center gap-4">
            <div className="flex shrink-0 items-center gap-2.5">
              <div aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-primary/5 text-xl text-primary">
                {space.emoji || <Box className="size-5" />}
              </div>
              <div className="min-w-0 max-w-[20rem]">
                <h1 className="truncate text-lg font-semibold leading-tight" title={space.title || space.spaceName}>{space.title || space.spaceName}</h1>
                <p className="truncate font-mono text-xs leading-relaxed text-muted-foreground" title={space.spaceId}>{space.spaceId}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-0.5">
              <div className="flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
                <SpaceStatusBadge stage={space.stage} />
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 text-xs"><span className="text-muted-foreground">Alias:</span><ManagerAlias resource={{kind:'spaces',accountId:identifier.accountId,owner:identifier.owner,name:identifier.spaceName}} alias={space.managerAlias} description={space.managerDescription} disabled={isSyncing||isFetching}/></span>
                <Badge variant="secondary" className="capitalize">
                  {space.sdk || 'Unknown SDK'}
                </Badge>
                <Badge variant="outline">
                  {space.privateSpace === true ? <Lock className="size-3" /> : <Globe className="size-3" />}
                  {space.visibility ?? (space.privateSpace == null ? 'Unknown' : space.privateSpace ? 'Private' : 'Public')}
                </Badge>
              </div>
              <div className="flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground" title={space.syncedAt ?? undefined}>
                <Clock aria-hidden="true" className="size-3.5 shrink-0" />
                <span>Last synced:</span>
                <span className="tabular-nums">{formatDate(space.syncedAt)}</span>
              </div>
            </div>
          </div>
        </div>
        <div data-slot="space-detail-action-row" className="min-w-0 overflow-x-auto overscroll-x-contain border-t px-3 py-2">
          <div className="flex min-w-max flex-nowrap items-center gap-4">
            {!['terminal', 'file-manager'].includes(activeTab) && (
              <dl className="flex shrink-0 flex-nowrap items-center gap-x-4 whitespace-nowrap text-xs sm:text-sm">
                {resourceCards.map(({label, value, icon: Icon, color}) => (
                  <div key={label} className="flex shrink-0 items-center gap-1.5" title={label}>
                    <Icon aria-hidden="true" className={'size-4 shrink-0 ' + color} />
                    <dt className="text-muted-foreground">{label === 'Current Hardware' ? 'Hardware' : label === 'Repository Storage' ? 'Storage' : label}</dt>
                    <dd className="font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="ml-auto flex shrink-0 flex-nowrap items-center gap-2 [&_button]:h-8 [&_button]:whitespace-nowrap">
              <Button size="sm" variant="outline" onClick={handleBack}>
                <ArrowLeft className="size-4" />
                Spaces
              </Button>

              <Button
                size="sm"
                variant="outline"
                disabled={isFetching || isSyncing || applicationQuery.isFetching}
                onClick={handleRefresh}
              >
                <RefreshCw
                  className={`size-4 ${isFetching || applicationQuery.isFetching ? 'animate-spin' : ''}`}
                />
                Refresh
              </Button>

              <Button size="sm" disabled={isSyncing} onClick={handleSyncSpace}>
                {isSyncing ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <RefreshCw className="size-4" />
                )}

                {isSyncing ? 'Syncing...' : 'Sync'}
              </Button>
              {appUrl && <Button size="sm" variant="outline" asChild><a href={appUrl} target="_blank" rel="noreferrer" title={appUrl}><ExternalLink className="size-4" /> Open app</a></Button>}
              <ResourceActions mode="detail" appUrl={appUrl}
                resource={{ kind: 'spaces', accountId: identifier.accountId, owner: identifier.owner, name: identifier.spaceName }}
                privateValue={space.privateSpace}
                sdk={space.sdk}
                stage={space.stage}
                disabled={isSyncing || isFetching || isError}
                onDeleted={handleBack}
                onRenamed={(name) => navigate(`/huggingface/spaces/${encodeURIComponent(identifier.accountId)}/${encodeURIComponent(identifier.owner)}/${encodeURIComponent(name)}`, { replace: true })}
              />
            </div>
          </div>
        </div>
      </header>

      {isError && <p role="alert" className="text-sm text-destructive">Refresh failed; showing last loaded Space information.</p>}

      {/* Tabs */}

      <Tabs
        value={activeTab}
        onValueChange={changeTab}
        className="w-full min-w-0 gap-3"
      >
        <WorkspaceTabs compact tabs={[
          { value: 'overview', label: 'Overview', icon: LayoutDashboard },
          { value: 'runtime', label: 'Runtime', icon: Activity },
          { value: 'environment', label: 'Environment', icon: KeyRound },
          { value: 'logs', label: 'Logs', icon: ScrollText },
          { value: 'terminal', label: 'Terminal', icon: TerminalIcon },
          { value: 'files', label: 'Files & revisions', icon: FolderGit2 },
          { value: 'file-manager', label: 'File Manager', icon: FolderOpen },
          { value: 'space-json', label: 'Space JSON', icon: FileJson },
          { value: 'runtime-json', label: 'Runtime JSON', icon: FileJson },
        ]} />

        {/* Overview Tab */}

        <TabsContent value="overview" className="space-y-4">
          <DetailSection
            title="Space Information"
            description="Repository and application configuration."
          >
            <DetailItem label="Space ID" value={space.spaceId} />

            <DetailItem label="Space Name" value={space.spaceName} />

            {space.description?.trim() && (
              <div className="min-w-0 md:col-span-2 xl:col-span-3">
                <DetailItem label="Description" value={space.description} />
              </div>
            )}

            <DetailItem label="Author" value={space.author} />

            <DetailItem label="Account ID" value={space.accountId} />

            <DetailItem label="SDK" value={space.sdk} />

            <DetailItem label="SDK Version" value={space.sdkVersion} />

            <DetailItem label="Visibility" value={space.visibility} />

            <DetailItem
              label="Private Repository"
              value={formatBoolean(space.privateSpace)}
            />

            <DetailItem
              label="Disabled"
              value={formatBoolean(space.disabled)}
            />

            <DetailItem label="Application URL" value={
              appUrl ? <div className="space-y-1">
                <a className="text-primary break-all hover:underline" href={appUrl} target="_blank" rel="noreferrer">{appUrl}</a>
                {applicationStale && <p className="text-xs font-normal text-amber-600 dark:text-amber-400">Live lookup failed; showing the last known provider URL.</p>}
              </div> : applicationLoading ? <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Loader2 className="size-3.5 animate-spin"/>Checking Hugging Face…</span>
                : applicationQuery.isError ? <span className="text-muted-foreground">Unable to retrieve application URL. Refresh to retry.</span>
                : <span className="text-muted-foreground">Hugging Face did not report an application URL.</span>
            } />

            <DetailItem
              label="Repository URL"
              value={
                <a
                  className="text-primary break-all hover:underline"
                  href={space.repositoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {space.repositoryUrl}
                </a>
              }
            />
          </DetailSection>

          <DetailSection
            title="Timestamps"
            description="Repository creation, modification and synchronization."
          >
            <DetailItem
              label="Created At"
              value={formatDate(space.spaceCreatedAt)}
            />

            <DetailItem
              label="Last Modified"
              value={formatDate(space.spaceUpdatedAt)}
            />

            <DetailItem
              label="Last Synchronized"
              value={formatDate(space.syncedAt)}
            />
          </DetailSection>

          {/* Tags */}

          <div className="bg-card rounded-xl border p-5">
            <h3 className="mb-4 font-semibold">Tags</h3>

            <div className="flex flex-wrap gap-2">
              {space.tags?.length ? (
                space.tags.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    {tag}
                  </Badge>
                ))
              ) : (
                <p className="text-muted-foreground text-sm">
                  No tags available
                </p>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Runtime Tab */}

        <TabsContent value="runtime" className="space-y-4">
          <DetailSection
            title="Runtime Status"
            description="Last synchronized execution state."
          >
            <DetailItem
              label="Current Stage"
              value={<SpaceStatusBadge stage={space.stage} />}
            />

            <DetailItem
              label="Sleep Timeout"
              value={formatSleepTime(space.sleepTime)}
            />

            <DetailItem
              label="Last Synchronized"
              value={formatDate(space.syncedAt)}
            />
          </DetailSection>

          <DetailSection
            title="Hardware Configuration"
            description="Current and requested compute resources."
          >
            <DetailItem
              label="Current Hardware"
              value={space.currentHardware}
            />

            <DetailItem
              label="Requested Hardware"
              value={space.requestedHardware}
            />

            <DetailItem
              label="Hardware Change"
              value={
                !space.currentHardware || !space.requestedHardware
                  ? 'Unknown'
                  : space.currentHardware === space.requestedHardware
                    ? 'No change requested'
                    : 'Requested hardware differs'
              }
            />
          </DetailSection>

          <DetailSection
            title="Storage and Replicas"
            description="Storage allocation and runtime scaling."
          >
            <DetailItem label="Storage Configuration" value={space.storage} />

            <DetailItem
              label="Repository Storage Used"
              value={formatBytes(space.usedStorage)}
            />

            <DetailItem
              label="Current Replicas"
              value={space.currentReplicas}
            />

            <DetailItem
              label="Requested Replicas"
              value={space.requestedReplicas}
            />
          </DetailSection>

          <div
            className="bg-muted/30 text-muted-foreground flex items-center gap-3
              rounded-xl border p-4 text-sm"
          >
            <Activity className="size-5 shrink-0" />
            Runtime information reflects the last synchronization. Use Sync
            Space to retrieve the latest status from Hugging Face.
          </div>
        </TabsContent>

        {/* Complete Space Metadata */}

        <TabsContent value="environment">
          {activeTab === 'environment' && <SpaceEnvironmentTab key={JSON.stringify(identifier)} identifier={identifier} />}
        </TabsContent>
        <TabsContent value="logs" forceMount hidden={activeTab !== 'logs'} className={activeTab === 'logs' ? 'min-w-0' : 'hidden'}>
          {(activeTab === 'logs' || visited.includes('logs')) && <SpaceLogsTab key={JSON.stringify(identifier)} identifier={identifier} active={activeTab === 'logs'} />}
        </TabsContent>
        <TabsContent value="terminal" forceMount hidden={activeTab!=='terminal'} className={activeTab==='terminal'?'mt-0 min-w-0':'hidden'}>
          {(activeTab === 'terminal'||visited.includes('terminal')) && <SpaceTerminalTab key={JSON.stringify([identifier.accountId, identifier.owner, identifier.spaceName])} accountId={identifier.accountId} owner={identifier.owner} spaceName={identifier.spaceName} appUrl={appUrl} active={activeTab==='terminal'} />}
        </TabsContent>
        <TabsContent value="files">
          {activeTab === 'files' && <RepositoryFiles key={space.spaceId} resource={{ kind: 'spaces', accountId: identifier.accountId, owner: identifier.owner, name: identifier.spaceName }} />}
        </TabsContent>
        <TabsContent value="file-manager" forceMount hidden={activeTab!=='file-manager'} className={activeTab==='file-manager'?'min-w-0':'hidden'}>
          {(activeTab==='file-manager'||visited.includes('file-manager'))&&<SpaceBucketFiles key={JSON.stringify(identifier)} accountId={identifier.accountId} owner={identifier.owner} spaceName={identifier.spaceName} active={activeTab==='file-manager'}/>}
        </TabsContent>
        <TabsContent value="space-json">
          <HfJsonViewer
            title="Complete Space Metadata"
            data={metadataQuery.data}
            isLoading={metadataQuery.isLoading || metadataQuery.isFetching}
            isError={metadataQuery.isError}
            onRetry={() => metadataQuery.refetch()}
          />
        </TabsContent>

        {/* Complete Runtime Metadata */}

        <TabsContent value="runtime-json">
          <HfJsonViewer
            title="Complete Runtime Metadata"
            data={runtimeQuery.data}
            isLoading={runtimeQuery.isLoading || runtimeQuery.isFetching}
            isError={runtimeQuery.isError}
            onRetry={() => runtimeQuery.refetch()}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
