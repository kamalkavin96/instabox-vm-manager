import { toast } from 'sonner';
import { RefreshCw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSyncCloudflareR2BucketsMutation } from '../api/cloudflareR2Api';

interface SyncBucketsButtonProps {
  accountId: string;
}

export function SyncBucketsButton({ accountId }: SyncBucketsButtonProps) {
  const [syncBuckets, { isLoading }] = useSyncCloudflareR2BucketsMutation();

  const handleSync = async () => {
    try {
      await syncBuckets({ accountId, removeMissing: true }).unwrap();
      toast.success('R2 buckets synchronized successfully');
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || 'Failed to synchronize R2 buckets');
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleSync}
      disabled={isLoading || !accountId}
      className="gap-2"
    >
      {isLoading ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <RefreshCw className="size-4" />
      )}
      Sync Buckets
    </Button>
  );
}
