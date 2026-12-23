import { HardDrive, Globe, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { CloudflareR2Bucket } from '../types/r2.types';

interface BucketStatsProps {
  buckets: CloudflareR2Bucket[];
}

export function BucketStats({ buckets }: BucketStatsProps) {
  const totalBuckets = buckets.length;
  const jurisdictions = new Set(buckets.map((b) => b.jurisdiction).filter(Boolean)).size;
  const locations = new Set(buckets.map((b) => b.location).filter(Boolean)).size;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Total Buckets
          </CardTitle>
          <HardDrive className="size-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalBuckets}</div>
          <p className="text-xs text-muted-foreground mt-1">Active R2 storage buckets</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Locations
          </CardTitle>
          <Globe className="size-4 text-green-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{locations}</div>
          <p className="text-xs text-muted-foreground mt-1">Configured location hints</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Jurisdictions
          </CardTitle>
          <ShieldAlert className="size-4 text-purple-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{jurisdictions}</div>
          <p className="text-xs text-muted-foreground mt-1">Restricted data jurisdictions</p>
        </CardContent>
      </Card>
    </div>
  );
}
