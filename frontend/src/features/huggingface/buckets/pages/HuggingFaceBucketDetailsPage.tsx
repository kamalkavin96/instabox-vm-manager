import ManagerAlias from '../../shared/ManagerAlias';
import HfJsonViewer from '../../shared/HfJsonViewer';
import BucketActions from '../components/BucketActions';
import WorkspaceTabs from '../../shared/WorkspaceTabs';
import { useState } from 'react';

import type { ReactNode } from 'react';

import { useNavigate, useParams } from 'react-router-dom';

import { skipToken } from '@reduxjs/toolkit/query';

import {
  ArrowLeft,
  Database,
  HardDrive,
  Files,
  Globe,
  RefreshCw,
  Copy,
  Check,
  Cloud,
  AlertCircle,
  Clock, LayoutDashboard, FolderOpen, FileJson,
} from 'lucide-react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

import { Tabs, TabsContent } from '@/components/ui/tabs';

import {
  useGetHuggingFaceBucketQuery,
  useSyncHuggingFaceBucketMutation,
  useGetHuggingFaceBucketMetadataQuery,
} from '../api/huggingFaceBucketApi';

import BucketVisibilityBadge from '../components/BucketVisibilityBadge';
import BucketFileExplorer from '../components/BucketFileExplorer';

import {
  formatBytes,
  formatDate,
  getProviderName,
  getRegionName,
  getBucketDetailsPath,
} from '../utils/bucket.utils';

// --------------------------------------------------
// Detail Item
// --------------------------------------------------

interface DetailItemProps {
  label: string;
  value: ReactNode;
}

const DetailItem = ({ label, value }: DetailItemProps) => (
  <div className="min-w-0 space-y-1.5">
    <p className="text-muted-foreground text-xs font-medium">{label}</p>

    <div className="text-sm font-medium break-all">
      {value ?? 'Not available'}
    </div>
  </div>
);

// --------------------------------------------------
// Copy Field
// --------------------------------------------------

interface CopyFieldProps {
  label: string;
  value: string;
}

const CopyField = ({ label, value }: CopyFieldProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);

      setCopied(true);

      toast.success(`${label} copied`);

      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Unable to copy value');
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>

      <div className="bg-muted/30 flex items-center gap-2 rounded-lg border p-3">
        <code className="min-w-0 flex-1 text-xs break-all">{value}</code>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleCopy}
          title={`Copy ${label}`}
        >
          {copied ? (
            <Check className="size-4 text-emerald-500" />
          ) : (
            <Copy className="size-4" />
          )}
        </Button>
      </div>
    </div>
  );
};

// --------------------------------------------------
// Bucket Details Page
// --------------------------------------------------

const HuggingFaceBucketDetailsPage = () => {
  const navigate = useNavigate();

  const { accountId, owner, bucketName } = useParams<{
    accountId: string;
    owner: string;
    bucketName: string;
  }>();

  const [activeTab, setActiveTab] = useState('overview');
  const [filesVisited,setFilesVisited]=useState(false);

  // --------------------------------------------------
  // Bucket identifier
  // --------------------------------------------------

  const identifier =
    accountId && owner && bucketName ? { accountId, owner, bucketName } : null;

  // --------------------------------------------------
  // Bucket details query
  // --------------------------------------------------

  const {
    currentData: bucket,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetHuggingFaceBucketQuery(identifier ?? skipToken);

  // --------------------------------------------------
  // Bucket metadata query
  // --------------------------------------------------

  const {
    currentData: metadata,
    isLoading: metadataLoading,
    isFetching: metadataFetching,
    isError: metadataError,
    refetch: refetchMetadata,
  } = useGetHuggingFaceBucketMetadataQuery(
    activeTab === 'jsonb' && identifier ? identifier : skipToken
  );

  // --------------------------------------------------
  // Mutations
  // --------------------------------------------------

  const [syncBucket, { isLoading: syncing }] =
    useSyncHuggingFaceBucketMutation();

  // --------------------------------------------------
  // Action state
  // --------------------------------------------------

  const isActionBusy = isFetching || syncing;

  // --------------------------------------------------
  // Back to bucket listing
  // --------------------------------------------------

  const handleBack = () => {
    navigate('/huggingface/buckets');
  };

  // --------------------------------------------------
  // Synchronize bucket
  // --------------------------------------------------

  const handleSync = async () => {
    if (!identifier) {
      return;
    }

    try {
      const updatedBucket = await syncBucket(identifier).unwrap();

      toast.success(`${updatedBucket.bucketName} synchronized successfully`);
    } catch {
      toast.error(
        'Bucket synchronization failed. If the bucket was deleted remotely, synchronize the account bucket list.'
      );
    }
  };

  // --------------------------------------------------
  // Refresh bucket
  // --------------------------------------------------

  const handleRefresh = () => {
    refetch();

    if (activeTab === 'jsonb') {
      refetchMetadata();
    }
  };

  // --------------------------------------------------
  // --------------------------------------------------



  // --------------------------------------------------
  // Invalid identifier
  // --------------------------------------------------

  if (!identifier) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={handleBack}>
          <ArrowLeft className="size-4" />
          Back to Buckets
        </Button>

        <p>Invalid bucket identifier.</p>
      </div>
    );
  }

  // --------------------------------------------------
  // Loading state
  // --------------------------------------------------

  if (isLoading || (isFetching && !bucket)) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-20 w-full rounded-lg" />

        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-28" />

          <Skeleton className="h-28" />

          <Skeleton className="h-28" />
        </div>

        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  // --------------------------------------------------
  // Error state
  // --------------------------------------------------

  if (!bucket) {
    const notFound = error && 'status' in error && error.status === 404;

    return (
      <div
        className="flex flex-col items-center gap-4 rounded-xl border p-12
          text-center"
      >
        <AlertCircle className="text-muted-foreground size-12" />

        <h3 className="text-lg font-semibold">
          {notFound ? 'Bucket no longer available' : 'Unable to load bucket'}
        </h3>

        <p className="text-muted-foreground text-sm">
          {notFound
            ? 'The bucket may have been removed or renamed during synchronization.'
            : 'Unable to retrieve the stored bucket details.'}
        </p>

        <div className="flex gap-2">
          <Button variant="outline" onClick={handleBack}>
            <ArrowLeft className="size-4" />
            Back to Buckets
          </Button>

          <Button onClick={() => refetch()}>Retry</Button>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // Bucket statistics
  // --------------------------------------------------

  const stats = [
    {
      label: 'Storage Used',
      value: formatBytes(bucket.size),
      icon: HardDrive,
    },
    {
      label: 'Total Files',
      value: bucket.totalFiles?.toLocaleString() ?? 'N/A',
      icon: Files,
    },
    {
      label: 'CDN Regions',
      value: bucket.cdnRegions?.length ?? 0,
      icon: Globe,
    },
  ];

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div className="w-full min-w-0 space-y-4">
      <header className="min-w-0 rounded-lg border bg-card">
        <div data-slot="bucket-detail-title-row" className="min-w-0 overflow-x-auto overscroll-x-contain px-3 py-2">
          <div className="flex min-w-max flex-nowrap items-center gap-4">
            <div className="flex shrink-0 items-center gap-2.5">
              <div aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-primary/5 text-primary">
                <Database className="size-5" />
              </div>
              <div className="min-w-0 max-w-[20rem]">
                <h1 className="truncate text-lg font-semibold leading-tight" title={bucket.bucketName}>{bucket.bucketName}</h1>
                <p className="truncate font-mono text-xs leading-relaxed text-muted-foreground" title={bucket.bucketId}>{bucket.bucketId}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-0.5">
              <div className="flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
                <BucketVisibilityBadge privateBucket={bucket.privateBucket} />
                <Badge variant="secondary">Storage Bucket</Badge>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 text-xs">
                  <span className="text-muted-foreground">Alias:</span>
                  <ManagerAlias resource={{kind:'buckets',accountId:identifier.accountId,owner:identifier.owner,name:identifier.bucketName}} alias={bucket.managerAlias} description={bucket.managerDescription} disabled={isActionBusy}/>
                </span>
              </div>
              <div className="flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground" title={bucket.syncedAt ?? undefined}>
                <Clock aria-hidden="true" className="size-3.5 shrink-0" />
                <span>Last synced:</span>
                <span className="tabular-nums">{formatDate(bucket.syncedAt)}</span>
              </div>
            </div>
          </div>
        </div>
        <div data-slot="bucket-detail-action-row" className="min-w-0 overflow-x-auto overscroll-x-contain border-t px-3 py-2">
          <div className="flex min-w-max flex-nowrap items-center gap-4">
            {activeTab !== 'files' && (
              <dl className="flex shrink-0 flex-nowrap items-center gap-x-4 whitespace-nowrap text-xs sm:text-sm">
                {stats.map(({label, value, icon: Icon}) => (
                  <div key={label} className="flex shrink-0 items-center gap-1.5">
                    <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="ml-auto flex shrink-0 flex-nowrap items-center gap-2 [&_button]:h-8 [&_button]:whitespace-nowrap">
              <Button size="sm" variant="outline" onClick={handleBack}>
                <ArrowLeft className="size-4" />
                Buckets
              </Button>
              <Button size="sm" variant="outline" onClick={handleRefresh} disabled={isActionBusy}>
                <RefreshCw className={`size-4 ${isFetching ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button size="sm" onClick={handleSync} disabled={isActionBusy}>
                <RefreshCw className={`size-4 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Syncing...' : 'Sync'}
              </Button>
              <BucketActions
                key={bucket.bucketId}
                bucket={bucket}
                mode="detail"
                disabled={isActionBusy || isError}
                showSync={false}
                onDeleted={handleBack}
                onRenamed={renamed => {
                  setActiveTab('overview');
                  navigate(getBucketDetailsPath(renamed), { replace: true });
                }}
              />
            </div>
          </div>
        </div>
      </header>

      {isError && <p role="alert" className="text-sm text-destructive">Refresh failed; showing last loaded bucket information.</p>}

      {/* Tabs */}

      <Tabs
        value={activeTab}
        onValueChange={tab=>{setActiveTab(tab);if(tab==='files')setFilesVisited(true);}}
        className="w-full min-w-0 space-y-4"
      >
        <WorkspaceTabs tabs={[
          { value: 'overview', label: 'Overview', icon: LayoutDashboard },
          { value: 'files', label: 'Files', icon: FolderOpen },
          { value: 'cdn', label: 'CDN Regions', icon: Cloud },
          { value: 'jsonb', label: 'Raw JSON', icon: FileJson },
        ]} />

        {/* Overview */}

        <TabsContent value="overview" className="space-y-5">
          <div className="bg-card rounded-xl border p-6">
            <h3 className="mb-5 font-semibold">Bucket Information</h3>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem label="Database ID" value={bucket.id} />

              <DetailItem label="Internal ID" value={bucket.internalId} />

              <DetailItem label="Account ID" value={bucket.accountId} />

              <DetailItem label="Bucket ID" value={bucket.bucketId} />

              <DetailItem label="Bucket Name" value={bucket.bucketName} />

              <DetailItem label="Owner" value={bucket.owner} />

              <DetailItem label="Author" value={bucket.author} />

              <DetailItem label="Repository Type" value={bucket.repoType} />

              <DetailItem
                label="Visibility"
                value={
                  <BucketVisibilityBadge privateBucket={bucket.privateBucket} />
                }
              />

              <DetailItem
                label="Storage Used"
                value={formatBytes(bucket.size)}
              />

              <DetailItem
                label="Storage in Bytes"
                value={bucket.size?.toLocaleString()}
              />

              <DetailItem
                label="Total Files"
                value={bucket.totalFiles?.toLocaleString()}
              />

              <DetailItem
                label="Created At"
                value={formatDate(bucket.bucketCreatedAt)}
              />

              <DetailItem
                label="Updated At"
                value={formatDate(bucket.bucketUpdatedAt)}
              />

              <DetailItem
                label="Last Synced"
                value={formatDate(bucket.syncedAt)}
              />
            </div>
          </div>

          {/* Connection information */}

          <div className="bg-card space-y-5 rounded-xl border p-6">
            <h3 className="font-semibold">Connection Information</h3>

            <CopyField label="Bucket URL" value={bucket.bucketUrl} />

            <CopyField label="Bucket URI" value={bucket.bucketUri} />
          </div>
        </TabsContent>

        {/* File Explorer */}

        <TabsContent value="files" forceMount hidden={activeTab!=='files'} className={activeTab==='files'?'min-w-0':'hidden'}>
          {(activeTab === 'files'||filesVisited) && (
            <BucketFileExplorer
              key={bucket.bucketId}
              identifier={identifier}
              bucketUri={bucket.bucketUri}
            />
          )}
        </TabsContent>

        {/* CDN Regions */}

        <TabsContent value="cdn">
          <div className="bg-card rounded-xl border p-6">
            <h3 className="font-semibold">CDN Distribution</h3>

            <p className="text-muted-foreground mt-1 text-sm">
              Content delivery regions reported by Hugging Face.
            </p>

            {bucket.cdnRegions?.length ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {bucket.cdnRegions.map((region, index) => (
                  <div
                    key={`${region.provider}-${region.region}-${index}`}
                    className="bg-muted/20 rounded-xl border p-5"
                  >
                    <div
                      className="bg-primary/10 flex size-10 items-center
                        justify-center rounded-lg"
                    >
                      <Cloud className="text-primary size-5" />
                    </div>

                    <h4 className="mt-3 font-semibold">
                      {getProviderName(region.provider)}
                    </h4>

                    <p className="text-muted-foreground mt-1 text-sm">
                      {getRegionName(region.region)}
                    </p>

                    <div className="mt-4 flex gap-2">
                      <Badge variant="outline" className="uppercase">
                        {region.provider}
                      </Badge>

                      <Badge variant="secondary" className="uppercase">
                        {region.region}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-12">
                <Globe className="text-muted-foreground size-12" />

                <p className="text-muted-foreground text-sm">
                  No CDN regions reported
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* Raw JSON */}

        <TabsContent value="jsonb">
          <HfJsonViewer title="Bucket source metadata" data={metadata} isLoading={metadataLoading||metadataFetching} isError={metadataError} onRetry={()=>void refetchMetadata()}/>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default HuggingFaceBucketDetailsPage;
