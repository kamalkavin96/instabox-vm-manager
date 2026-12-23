import { useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CloudflareR2Bucket } from '../types/r2.types';
import { useDeleteCloudflareR2BucketMutation } from '../api/cloudflareR2Api';

interface DeleteBucketModalProps {
  isOpen: boolean;
  onClose: () => void;
  bucket: CloudflareR2Bucket;
}

export function DeleteBucketModal({ isOpen, onClose, bucket }: DeleteBucketModalProps) {
  const [deleteBucket, { isLoading }] = useDeleteCloudflareR2BucketMutation();
  const [confirmName, setConfirmName] = useState('');

  const handleDelete = async () => {
    if (confirmName !== bucket.bucketName) return;
    try {
      await deleteBucket({
        accountId: bucket.accountId,
        bucketName: bucket.bucketName,
      }).unwrap();
      toast.success(`R2 bucket "${bucket.bucketName}" deleted successfully`);
      onClose();
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || 'Failed to delete R2 bucket');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <Trash2 className="size-5" />
            Delete R2 Bucket
          </DialogTitle>
          <DialogDescription>
            This action cannot be undone. This will permanently delete the R2 bucket{' '}
            <span className="font-semibold text-foreground">{bucket.bucketName}</span> and all data within it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="confirm">
              Type <span className="font-mono font-semibold">{bucket.bucketName}</span> to confirm:
            </Label>
            <Input
              id="confirm"
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={bucket.bucketName}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isLoading || confirmName !== bucket.bucketName}
          >
            {isLoading && <Loader2 className="size-4 animate-spin mr-2" />}
            Delete Bucket
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
