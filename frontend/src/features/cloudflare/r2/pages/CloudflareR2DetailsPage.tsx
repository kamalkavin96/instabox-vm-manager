import { useParams, useNavigate } from 'react-router-dom';
import { HardDrive, ArrowLeft, RefreshCw, Trash2, Globe, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useGetCloudflareR2BucketQuery,
  useSyncCloudflareR2BucketMutation,
} from '../api/cloudflareR2Api';
import { R2JsonPanel } from '../components/R2JsonPanel';
import { DeleteBucketModal } from '../components/DeleteBucketModal';
import { useState } from 'react';

export default function CloudflareR2DetailsPage() {
  const { accountId, bucketName } = useParams<{ accountId: string; bucketName: string }>();
  const navigate = useNavigate();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const decodedAccountId = decodeURIComponent(accountId ?? '');
  const decodedBucketName = decodeURIComponent(bucketName ?? '');

  const bucketQuery = useGetCloudflareR2BucketQuery(
    { accountId: decodedAccountId, bucketName: decodedBucketName },
    { skip: !decodedAccountId || !decodedBucketName }
  );

  const [syncBucket, { isLoading: isSyncing }] = useSyncCloudflareR2BucketMutation();

  const bucket = bucketQuery.currentData;

  const handleSync = async () => {
    try {
      await syncBucket({ accountId: decodedAccountId, bucketName: decodedBucketName }).unwrap();
      toast.success('Bucket details synchronized');
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || 'Failed to sync bucket');
    }
  };

  if (bucketQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (bucketQuery.isError || !bucket) {
    return (
      <div className="space-y-6 py-12 text-center">
        <p className="text-destructive">R2 bucket not found or failed to load.</p>
        <Button variant="outline" onClick={() => navigate('/cloudflare/r2')}>
          <ArrowLeft className="size-4 mr-2" /> Back to R2 Storage
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AppPageHeader
        title={bucket.bucketName}
        subtitle={`Account ID: ${bucket.accountId}`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => navigate('/cloudflare/r2')}
            >
              <ArrowLeft className="size-4 mr-2" /> Back
            </Button>
            <Button
              variant="outline"
              onClick={handleSync}
              disabled={isSyncing}
            >
              <RefreshCw className={`size-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
              Sync
            </Button>
            <Button
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4 mr-2" /> Delete
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Location Hint</CardTitle>
            <Globe className="size-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{bucket.location || 'Automatic'}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Jurisdiction</CardTitle>
            <ShieldCheck className="size-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold">{bucket.jurisdiction || 'Standard'}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Created Date</CardTitle>
            <HardDrive className="size-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {bucket.bucketCreatedAt ? new Date(bucket.bucketCreatedAt).toLocaleString() : 'N/A'}
            </div>
          </CardContent>
        </Card>
      </div>

      <R2JsonPanel data={bucket.bucketDetails ?? bucket} title="Bucket Configuration & Metadata" />

      <DeleteBucketModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        bucket={bucket}
      />
    </div>
  );
}
