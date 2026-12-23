import { useNavigate } from 'react-router-dom';
import { HardDrive, DatabaseBackup, ArrowUpRight, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import StorageStatusBadge from './StorageStatusBadge';
import type { OracleStorage } from '../types/storage.types';
import { copyToClipboard } from '../../tenancies/utils/tenancy.utils';

interface Props {
  resources: OracleStorage[];
  tenancyNames?: Map<string, string>;
}

export default function StorageTable({ resources, tenancyNames }: Props) {
  const navigate = useNavigate();

  return (
    <div className="rounded-md border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-2 font-medium">Volume Name</th>
              <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Capacity</th>
              <th className="px-3 py-2 font-medium">Performance</th>
              <th className="px-3 py-2 font-medium">Region / Tenancy</th>
              <th className="px-3 py-2 font-medium">Resource ID</th>
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {resources.map((resource) => {
              const Icon = resource.resourceType.includes('BACKUP') ? DatabaseBackup : HardDrive;
              const tenancyLabel = tenancyNames?.get(resource.tenancyId) || resource.region;
              return (
                <tr key={`${resource.tenancyId}:${resource.resourceId}`} className="hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-violet-500/10 p-1.5 text-violet-500 shrink-0">
                        <Icon className="size-4" />
                      </span>
                      <button
                        onClick={() =>
                          navigate(
                            `/oracle/storage/${encodeURIComponent(resource.tenancyId)}/${encodeURIComponent(resource.resourceId)}`
                          )
                        }
                        className="truncate text-left font-semibold hover:underline"
                      >
                        {resource.displayName}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant="secondary" className="text-xs">
                      {resource.resourceType.replaceAll('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    <StorageStatusBadge status={resource.lifecycleState} />
                  </td>
                  <td className="px-3 py-2 tabular-nums font-semibold">
                    {resource.sizeInGBs == null ? '—' : `${resource.sizeInGBs} GB`}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-muted-foreground">
                    {resource.vpusPerGB == null ? '—' : `${resource.vpusPerGB} VPU/GB`}
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs">
                    <div>{resource.region}</div>
                    <div className="truncate max-w-[140px]" title={tenancyLabel}>{tenancyLabel}</div>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    <div className="flex items-center gap-1">
                      <span className="truncate max-w-[100px]" title={resource.resourceId}>
                        {resource.resourceId.slice(-8)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        onClick={() => void copyToClipboard(resource.resourceId, 'Resource ID')}
                      >
                        <Copy className="size-3" />
                      </Button>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          navigate(
                            `/oracle/storage/${encodeURIComponent(resource.tenancyId)}/${encodeURIComponent(resource.resourceId)}`
                          )
                        }
                      >
                        Manage
                        <ArrowUpRight className="size-3.5" />
                      </Button>
                    </div>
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
