import { useNavigate } from 'react-router-dom';
import { Database, ShieldCheck, ArrowUpRight, Files } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { OracleBucket } from '../types/objectStorage.types';
import { formatBytes } from '../utils/storage.utils';

interface Props {
  buckets: OracleBucket[];
  tenancyNames?: Map<string, string>;
}

export default function BucketTable({ buckets, tenancyNames }: Props) {
  const navigate = useNavigate();

  return (
    <div className="rounded-md border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-2 font-medium">Bucket Name</th>
              <th className="px-3 py-2 font-medium">Storage Tier</th>
              <th className="px-3 py-2 font-medium">Access Type</th>
              <th className="px-3 py-2 font-medium">Size Used</th>
              <th className="px-3 py-2 font-medium">Objects</th>
              <th className="px-3 py-2 font-medium">Region / Tenancy</th>
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {buckets.map((bucket) => {
              const tenancyLabel = tenancyNames?.get(bucket.tenancyId) ?? bucket.region;

              return (
                <tr
                  key={bucket.id}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <td className="px-3 py-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-teal-500/10 p-1.5 text-teal-600 shrink-0">
                        <Database className="size-4" />
                      </span>
                      <button
                        onClick={() => navigate(`/oracle/object-storage/${bucket.id}`)}
                        className="truncate text-left font-semibold hover:underline"
                      >
                        {bucket.bucketName}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant="outline" className="text-xs">
                      {bucket.storageTier}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge variant="secondary" className="text-xs">
                        <ShieldCheck className="mr-1 size-3" />
                        {bucket.publicAccessType === 'NoPublicAccess'
                          ? 'Private'
                          : bucket.publicAccessType}
                      </Badge>
                      {bucket.versioning === 'Enabled' && (
                        <Badge variant="outline" className="text-[10px] px-1 py-0">
                          Versioning
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2 tabular-nums font-semibold">
                    {formatBytes(bucket.approximateSize)}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Files className="size-3.5 text-muted-foreground" />
                      <span>{bucket.approximateCount ?? '—'}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs">
                    <div>{bucket.region}</div>
                    <div className="truncate max-w-[140px]" title={tenancyLabel}>
                      {tenancyLabel}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/oracle/object-storage/${bucket.id}`)}
                    >
                      Manage
                      <ArrowUpRight className="size-3.5" />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
