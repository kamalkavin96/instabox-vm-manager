import { DetailIcon } from "../../shared/components/OracleDashboard";
import { useState } from 'react';

import { useNavigate, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  Database,
  RefreshCw,
  Settings,
  Trash2,
  Copy,
} from 'lucide-react';

import { toast } from 'sonner';

import AppPageHeader from '@/components/common/AppPageHeader';

import { Button } from '@/components/ui/button';

import { Badge } from '@/components/ui/badge';

import { Skeleton } from '@/components/ui/skeleton';

import { Input } from '@/components/ui/input';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

import {
  useGetOracleBucketQuery,
  useSyncOracleBucketMutation,
  useDeleteOracleBucketMutation,
} from '../api/oracleObjectStorageApi';

import ObjectExplorer from '../components/ObjectExplorer';

import BucketSettingsModal from '../components/BucketSettingsModal';

import { formatBytes } from '../utils/storage.utils';

import {
  copyToClipboard,
  formatDate,
  getErrorMessage,
} from '../../tenancies/utils/tenancy.utils';

export default function OracleBucketDetailsPage() {
  const navigate = useNavigate();

  const { id } = useParams();

  const bucketId = Number(id);

  const [tab, setTab] = useState('objects');

  const [settingsOpen, setSettingsOpen] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);

  const [confirmation, setConfirmation] = useState('');

  const {
    currentData: bucket,

    isLoading,

    isError,
  } = useGetOracleBucketQuery(bucketId, {
    skip: !Number.isSafeInteger(bucketId) || bucketId <= 0,
  });

  const [sync, syncState] = useSyncOracleBucketMutation();

  const [remove, deleteState] = useDeleteOracleBucketMutation();

  async function handleSync() {
    try {
      await sync(bucketId).unwrap();

      toast.success('Bucket synchronized');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Synchronization failed'));
    }
  }

  async function handleDelete() {
    if (!bucket || confirmation !== bucket.bucketName) return;

    try {
      await remove(bucketId).unwrap();

      toast.success('Bucket deleted');

      navigate('/oracle/object-storage');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Bucket deletion failed'));
    }
  }

  if (isLoading) {
    return <Skeleton className="h-96" />;
  }

  if (isError || !bucket) {
    return <p>Bucket unavailable.</p>;
  }

  return (
    <div className="oracle-density space-y-3">
      <AppPageHeader
        title={bucket.bucketName}

        subtitle="Oracle Object Storage"

        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"

              onClick={() => navigate('/oracle/object-storage')}
            >
              <ArrowLeft className="size-4" />
              Back
            </Button>

            <Button
              variant="outline"

              disabled={syncState.isLoading}

              onClick={() => void handleSync()}
            >
              <RefreshCw
                className={`size-4 ${
                  syncState.isLoading ? 'animate-spin' : ''
                }`}
              />
              Sync
            </Button>

            <Button
              variant="outline"

              disabled={bucket.readOnly}

              onClick={() => setSettingsOpen(true)}
            >
              <Settings className="size-4" />
              Settings
            </Button>

            <Button
              variant="destructive"

              onClick={() => {
                setConfirmation('');

                setDeleteOpen(true);
              }}
            >
              <Trash2 className="size-4" />
              Delete Bucket
            </Button>
          </div>
        }
      />

      <Card size="sm">
        <CardContent className="oracle-detail-hero flex flex-wrap items-center gap-2 p-2">
          <div className="bg-violet-500/10 rounded-lg p-2 text-violet-500">
            <Database className="size-5" />
          </div>

          <div className="flex-1 space-y-2">
            <h2 className="text-lg font-semibold">{bucket.bucketName}</h2>

            <p className="text-muted-foreground">
              {bucket.namespaceName} · {bucket.region}
            </p>

            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{bucket.storageTier}</Badge>

              <Badge variant="outline">{bucket.publicAccessType}</Badge>

              <Badge variant="outline">Versioning: {bucket.versioning}</Badge>
            </div>
          </div>

          <div>
            <p className="text-muted-foreground text-sm">Approximate Storage</p>

            <p className="text-lg font-semibold">
              {formatBytes(bucket.approximateSize)}
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList variant="line" className="oracle-tabs">
          <TabsTrigger value="objects"><DetailIcon label="storage"/>Objects</TabsTrigger>

          <TabsTrigger value="overview"><DetailIcon label="name"/>Overview</TabsTrigger>

          <TabsTrigger value="security"><DetailIcon label="security"/>Security</TabsTrigger>

          <TabsTrigger value="tags"><DetailIcon label="description"/>Tags</TabsTrigger>

          <TabsTrigger value="raw"><DetailIcon label="id"/>Raw JSON</TabsTrigger>
        </TabsList>

        <TabsContent value="objects" className="mt-2">
          {tab === 'objects' && (
            <ObjectExplorer
              key={bucket.id}

              bucketId={bucket.id}

              readOnly={bucket.readOnly}
            />
          )}
        </TabsContent>

        <TabsContent value="overview" className="mt-2">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Bucket Information</CardTitle>
            </CardHeader>

            <CardContent className="grid gap-3 md:grid-cols-2">
              <Field label="Bucket Name" value={bucket.bucketName} />

              <Field label="Namespace" value={bucket.namespaceName} />

              <Field label="Bucket OCID" value={bucket.bucketId} />

              <Field label="Tenancy" value={bucket.tenancyId} />

              <Field label="Compartment" value={bucket.compartmentId} />

              <Field label="Region" value={bucket.region} />

              <Field label="Storage Tier" value={bucket.storageTier} />

              <Field label="Versioning" value={bucket.versioning} />

              <Field
                label="Object Count"

                value={String(bucket.approximateCount ?? 'Unknown')}
              />

              <Field
                label="Storage Usage"

                value={formatBytes(bucket.approximateSize)}
              />

              <Field
                label="Created"

                value={formatDate(bucket.bucketCreatedAt)}
              />

              <Field
                label="Last Synced"

                value={formatDate(bucket.syncedAt)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-2">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Security and Encryption</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              <Field
                label="Public Access"

                value={bucket.publicAccessType}
              />

              <Field
                label="Encryption"

                value={
                  bucket.kmsKeyId
                    ? 'Customer-managed key'
                    : 'Oracle-managed key'
                }
              />

              <Field
                label="KMS Key OCID"

                value={bucket.kmsKeyId}
              />

              <Field
                label="Read Only"

                value={String(bucket.readOnly)}
              />

              <Field
                label="Replication Enabled"

                value={String(bucket.replicationEnabled)}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tags" className="mt-2">
          <pre className="bg-muted overflow-auto rounded-lg p-3 text-xs">
            {JSON.stringify(
              {
                freeformTags: bucket.freeformTags,

                definedTags: bucket.definedTags,

                metadata: bucket.metadata,
              },
              null,
              2
            )}
          </pre>
        </TabsContent>

        <TabsContent value="raw" className="mt-2">
          <pre
            className="bg-muted max-h-[600px] overflow-auto rounded-lg p-3
              text-xs"
          >
            {JSON.stringify(bucket, null, 2)}
          </pre>
        </TabsContent>
      </Tabs>

      {settingsOpen && (
        <BucketSettingsModal
          bucket={bucket}

          onClose={() => setSettingsOpen(false)}
        />
      )}

      <Dialog
        open={deleteOpen}

        onOpenChange={(open) => {
          if (!deleteState.isLoading) setDeleteOpen(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Bucket</DialogTitle>

            <DialogDescription>
              This deletes the actual OCI bucket, not just the local inventory
              record.
            </DialogDescription>
          </DialogHeader>

          <p className="text-destructive text-sm">
            The bucket must be empty and have no remaining dependencies that
            prevent deletion. Objects will not be automatically deleted.
          </p>

          <Input
            placeholder={`Type ${bucket.bucketName}`}

            value={confirmation}

            onChange={(event) => setConfirmation(event.target.value)}
          />

          <DialogFooter>
            <Button
              variant="outline"

              onClick={() => setDeleteOpen(false)}

              disabled={deleteState.isLoading}
            >
              Cancel
            </Button>

            <Button
              variant="destructive"

              disabled={
                confirmation !== bucket.bucketName || deleteState.isLoading
              }

              onClick={() => void handleDelete()}
            >
              Delete Bucket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({
  label,

  value,
}: {
  label: string;

  value?: string | null;
}) {
  return (
    <div className="oracle-detail-row">
      <p className="flex items-center gap-2 text-muted-foreground text-xs"><DetailIcon label={label}/>{label}</p>

      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 text-sm font-medium break-all">
          {value ?? '—'}
        </p>

        {value && (
          <Button
            variant="ghost"

            size="icon"

            className="size-7"

            onClick={() => void copyToClipboard(value, label)}
          >
            <Copy className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
