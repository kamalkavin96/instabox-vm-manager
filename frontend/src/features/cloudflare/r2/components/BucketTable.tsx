import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HardDrive, Trash2, ExternalLink, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { CloudflareR2Bucket } from '../types/r2.types';
import { DeleteBucketModal } from './DeleteBucketModal';

interface BucketTableProps {
  buckets: CloudflareR2Bucket[];
  isLoading?: boolean;
}

export function BucketTable({ buckets, isLoading }: BucketTableProps) {
  const navigate = useNavigate();
  const [bucketToDelete, setBucketToDelete] = useState<CloudflareR2Bucket | null>(null);

  if (isLoading) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        Loading R2 buckets...
      </div>
    );
  }

  if (buckets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <HardDrive className="size-12 text-muted-foreground/50 mb-3" />
        <h3 className="text-lg font-medium">No R2 Buckets found</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Create or sync R2 buckets to manage your Cloudflare storage.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Bucket Name</TableHead>
              <TableHead>Account ID</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Jurisdiction</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {buckets.map((bucket) => (
              <TableRow
                key={bucket.id}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() =>
                  navigate(`/cloudflare/r2/${encodeURIComponent(bucket.accountId)}/${encodeURIComponent(bucket.bucketName)}`)
                }
              >
                <TableCell className="font-medium flex items-center gap-2">
                  <HardDrive className="size-4 text-blue-500" />
                  {bucket.bucketName}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {bucket.accountId}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="gap-1">
                    <Globe className="size-3" />
                    {bucket.location || 'Automatic'}
                  </Badge>
                </TableCell>
                <TableCell>
                  {bucket.jurisdiction ? (
                    <Badge variant="secondary">{bucket.jurisdiction}</Badge>
                  ) : (
                    <span className="text-muted-foreground text-xs">Standard</span>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {bucket.bucketCreatedAt
                    ? new Date(bucket.bucketCreatedAt).toLocaleDateString()
                    : 'N/A'}
                </TableCell>
                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        navigate(`/cloudflare/r2/${encodeURIComponent(bucket.accountId)}/${encodeURIComponent(bucket.bucketName)}`)
                      }
                      title="View Details"
                    >
                      <ExternalLink className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setBucketToDelete(bucket)}
                      title="Delete Bucket"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {bucketToDelete && (
        <DeleteBucketModal
          isOpen={!!bucketToDelete}
          onClose={() => setBucketToDelete(null)}
          bucket={bucketToDelete}
        />
      )}
    </>
  );
}
