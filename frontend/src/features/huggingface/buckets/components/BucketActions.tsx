import { useState } from 'react';
import { RefreshCw, Pencil, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ResourceActions from '../../shared/ResourceActions';
import { errorMessage } from '../../shared/hubManagementApi';
import { getBucketIdentifier } from '../utils/bucket.utils';
import type { HuggingFaceBucket } from '../types/bucket.types';
import { useSyncHuggingFaceBucketMutation, useDeleteHuggingFaceBucketMutation } from '../api/huggingFaceBucketApi';
import RenameBucketDialog from './RenameBucketDialog';

export default function BucketActions({ bucket, mode = 'menu', onRenamed, onDeleted, showSync = true, disabled }: {
  bucket: HuggingFaceBucket; mode?: 'menu' | 'inline' | 'detail'; onRenamed?: (bucket: HuggingFaceBucket) => void; onDeleted?: () => void; showSync?: boolean; disabled?: boolean;
}) {
  const identifier = getBucketIdentifier(bucket);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [sync, syncing] = useSyncHuggingFaceBucketMutation();
  const [remove, deleting] = useDeleteHuggingFaceBucketMutation();
  async function refresh() {
    try { await sync(identifier).unwrap(); toast.success('Bucket synchronized'); }
    catch (e) { toast.error(errorMessage(e)); }
  }
  async function deleteBucket() {
    if (deleting.isLoading || confirm !== bucket.bucketName) return;
    try { await remove(identifier).unwrap(); toast.success('Bucket deleted'); setDeleteOpen(false); onDeleted?.(); }
    catch (e) { toast.error(errorMessage(e)); }
  }
  return <>
    <ResourceActions mode={mode} resource={{ kind: 'buckets', accountId: identifier.accountId, owner: identifier.owner, name: identifier.bucketName }}
      privateValue={bucket.privateBucket} disabled={disabled || syncing.isLoading || deleting.isLoading}
      extraActions={[
        ...(showSync ? [{ label: syncing.isLoading ? 'Syncing…' : 'Sync bucket', icon: RefreshCw, onClick: () => void refresh() }] : []),
        { label: 'Rename', icon: Pencil, onClick: () => setRenameOpen(true) },
        { label: 'Delete bucket', icon: Trash2, destructive: true, onClick: () => { setConfirm(''); setDeleteOpen(true); } }
      ]} />
    <RenameBucketDialog bucket={bucket} open={renameOpen} onOpenChange={setRenameOpen} onSuccess={onRenamed} />
    <Dialog open={deleteOpen} onOpenChange={v => { if (!deleting.isLoading) setDeleteOpen(v); }}>
      <DialogContent><DialogHeader><DialogTitle>Delete {bucket.bucketName}?</DialogTitle><DialogDescription>This permanently deletes the remote bucket and every file in it. Type the bucket name to confirm.</DialogDescription></DialogHeader>
        <Input aria-label="Confirm bucket name" value={confirm} onChange={e => setConfirm(e.target.value)} />
        <DialogFooter><Button variant="outline" disabled={deleting.isLoading} onClick={() => setDeleteOpen(false)}>Cancel</Button><Button variant="destructive" disabled={deleting.isLoading || confirm !== bucket.bucketName} onClick={() => void deleteBucket()}>{deleting.isLoading && <Loader2 className="size-4 animate-spin" />} Delete bucket</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
