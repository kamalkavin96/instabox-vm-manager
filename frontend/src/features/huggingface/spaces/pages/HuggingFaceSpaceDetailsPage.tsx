import { RepositoryFiles } from '../../repositories/pages/HuggingFaceRepositoryDetailsPage';
import { CompactStats } from '../../shared/InventoryTable';
import ResourceActions from '../../shared/ResourceActions';
import WorkspaceTabs from '../../shared/WorkspaceTabs';
import SpaceTerminalTab from '../components/SpaceTerminalTab';
import { getSpaceAppUrl } from '../utils/spaceAppUrl';
import { useState, type ReactNode } from 'react';

import { useNavigate, useParams } from 'react-router-dom';

import { skipToken } from '@reduxjs/toolkit/query';

import {
  Activity,
  LayoutDashboard, FolderGit2, FileJson, Terminal as TerminalIcon,
  ArrowLeft,
  ExternalLink,
  Box,
  Check,
  Copy,
  Cpu,
  Database,
  Globe,
  Heart,
  Layers,
  Loader2,
  Lock,
  RefreshCw,
} from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

import { Tabs, TabsContent } from '@/components/ui/tabs';

import ResourceDetailHeader from '../../shared/ResourceDetailHeader';

import SpaceStatusBadge from '../components/SpaceStatusBadge';

import {
  useGetHuggingFaceSpaceQuery,
  useSyncHuggingFaceSpaceMutation,
  useGetHuggingFaceSpaceMetadataQuery,
  useGetHuggingFaceSpaceRuntimeQuery,
} from '../api/huggingFaceSpaceApi';

import type {
  HuggingFaceSpaceIdentifier,
  SpaceMetadata,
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

// Reusable JSON viewer

interface JsonViewerProps {
  title: string;
  data: SpaceMetadata | null | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

function JsonViewer({
  title,
  data,
  isLoading,
  isError,
  onRetry,
}: JsonViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (data == null) return;

    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));

      setCopied(true);

      toast.success('JSON copied to clipboard');

      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy JSON');
    }
  };

  return (
    <div className="bg-card rounded-xl border">
      <div className="flex items-center justify-between border-b p-4">
        <h3 className="font-semibold">{title}</h3>

        <Button
          variant="outline"
          size="sm"
          disabled={data == null || isLoading}
          onClick={handleCopy}
        >
          {copied ? (
            <Check className="size-4 text-emerald-500" />
          ) : (
            <Copy className="size-4" />
          )}

          {copied ? 'Copied' : 'Copy JSON'}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3 p-5">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : isError ? (
        <div className="space-y-3 p-8 text-center">
          <p className="text-destructive text-sm">Unable to load metadata.</p>

          <Button variant="outline" size="sm" onClick={onRetry}>
            Try Again
          </Button>
        </div>
      ) : data == null ? (
        <div className="text-muted-foreground p-10 text-center text-sm">
          No metadata available.
        </div>
      ) : (
        <pre
          className="bg-muted/40 max-h-[650px] overflow-auto rounded-b-xl p-5
            font-mono text-xs leading-relaxed"
        >
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}

// Formatting utilities

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleString() : 'Not available';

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

  const appUrl = getSpaceAppUrl(space.host, space.subdomain);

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

      <ResourceDetailHeader
        title={space.title || space.spaceName}
        subtitle={space.spaceId}
        icon={space.emoji || <Box className="size-5" />}
        description={space.description}
        syncedAt={space.syncedAt}
        badges={
          <>
            <SpaceStatusBadge stage={space.stage} />
            <Badge variant="secondary" className="capitalize">
              {space.sdk || 'Unknown SDK'}
            </Badge>
            <Badge variant="outline">
              {space.privateSpace === true ? <Lock className="size-3" /> : <Globe className="size-3" />}
              {space.visibility ?? (space.privateSpace == null ? 'Unknown' : space.privateSpace ? 'Private' : 'Public')}
            </Badge>
          </>
        }
        actions={
          <>
            <Button variant="outline" onClick={handleBack}>
              <ArrowLeft className="size-4" />
              Spaces
            </Button>

            <Button
              variant="outline"
              disabled={isFetching || isSyncing}
              onClick={handleRefresh}
            >
              <RefreshCw
                className={`size-4 ${isFetching ? 'animate-spin' : ''}`}
              />
              Refresh
            </Button>

            <Button disabled={isSyncing} onClick={handleSyncSpace}>
              {isSyncing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}

              {isSyncing ? 'Syncing...' : 'Sync'}
            </Button>
            {appUrl && <Button variant="outline" asChild><a href={appUrl} target="_blank" rel="noreferrer" title={appUrl}><ExternalLink className="size-4" /> Open app</a></Button>}
            <ResourceActions mode="detail" appUrl={appUrl}
              resource={{ kind: 'spaces', accountId: identifier.accountId, owner: identifier.owner, name: identifier.spaceName }}
              privateValue={space.privateSpace}
              sdk={space.sdk}
              stage={space.stage}
              disabled={isSyncing || isFetching || isError}
              onDeleted={handleBack}
              onRenamed={(name) => navigate(`/huggingface/spaces/${encodeURIComponent(identifier.accountId)}/${encodeURIComponent(identifier.owner)}/${encodeURIComponent(name)}`, { replace: true })}
            />

          </>
        }
      />

      {isError && <p role="alert" className="text-sm text-destructive">Refresh failed; showing last loaded Space information.</p>}
      {/* Resource Cards */}

      <CompactStats items={resourceCards} />

      {/* Tabs */}

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="w-full min-w-0 space-y-4"
      >
        <WorkspaceTabs tabs={[
          { value: 'overview', label: 'Overview', icon: LayoutDashboard },
          { value: 'runtime', label: 'Runtime', icon: Activity },
          { value: 'terminal', label: 'Terminal', icon: TerminalIcon },
          { value: 'files', label: 'Files & revisions', icon: FolderGit2 },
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

            <DetailItem label="Application URL" value={appUrl ? <a className="text-primary break-all hover:underline" href={appUrl} target="_blank" rel="noreferrer">{appUrl}</a> : 'Not available; sync Space metadata'} />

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

        <TabsContent value="terminal" className="mt-0 min-w-0">
          {activeTab === 'terminal' && <SpaceTerminalTab key={JSON.stringify([identifier.accountId, identifier.owner, identifier.spaceName])} accountId={identifier.accountId} owner={identifier.owner} spaceName={identifier.spaceName} appUrl={appUrl} />}
        </TabsContent>
        <TabsContent value="files">
          {activeTab === 'files' && <RepositoryFiles key={space.spaceId} resource={{ kind: 'spaces', accountId: identifier.accountId, owner: identifier.owner, name: identifier.spaceName }} />}
        </TabsContent>
        <TabsContent value="space-json">
          <JsonViewer
            title="Complete Space Metadata"
            data={metadataQuery.data}
            isLoading={metadataQuery.isLoading || metadataQuery.isFetching}
            isError={metadataQuery.isError}
            onRetry={() => metadataQuery.refetch()}
          />
        </TabsContent>

        {/* Complete Runtime Metadata */}

        <TabsContent value="runtime-json">
          <JsonViewer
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
