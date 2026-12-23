import { useNavigate } from 'react-router-dom';
import { HardDrive, Globe, Trash2, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { CloudflareR2Bucket } from '../types/r2.types';
import { DeleteBucketModal } from './DeleteBucketModal';
import { useState } from 'react';

interface BucketCardProps {
  bucket: CloudflareR2Bucket;
}

export function BucketCard({ bucket }: BucketCardProps) {
  const navigate = useNavigate();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  return (
    <>
      <Card
        className="cursor-pointer hover:border-primary/50 transition-colors flex flex-col justify-between"
        onClick={() =>
          navigate(`/cloudflare/r2/${encodeURIComponent(bucket.accountId)}/${encodeURIComponent(bucket.bucketName)}`)
        }
      >
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
              <HardDrive className="size-5" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold">{bucket.bucketName}</CardTitle>
              <p className="text-xs font-mono text-muted-foreground">{bucket.accountId}</p>
            </div>
          </div>
          <div onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:text-destructive"
              onClick={() => setIsDeleteOpen(true)}
              title="Delete Bucket"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Globe className="size-4" /> Location
            </span>
            <Badge variant="outline">{bucket.location || 'Automatic'}</Badge>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Jurisdiction</span>
            <span className="font-medium">{bucket.jurisdiction || 'Standard'}</span>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
            <span>Created: {bucket.bucketCreatedAt ? new Date(bucket.bucketCreatedAt).toLocaleDateString() : 'N/A'}</span>
            <Button variant="link" size="sm" className="h-auto p-0 text-xs">
              View <ExternalLink className="size-3 ml-1" />
            </Button>
          </div>
        </CardContent>
      </Card>

      <DeleteBucketModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        bucket={bucket}
      />
    </>
  );
}
