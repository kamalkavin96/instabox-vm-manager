import { useNavigate } from 'react-router-dom';
import { Server, Cpu, MemoryStick, Globe2, Copy, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { OracleInstance } from '../types/instance.types';
import { copyToClipboard } from '../../tenancies/utils/tenancy.utils';
import InstanceActions from './InstanceActions';
import InstanceStatusBadge from './InstanceStatusBadge';

interface InstanceTableProps {
  readonly instances: OracleInstance[];
}

export default function InstanceTable({ instances }: InstanceTableProps) {
  const navigate = useNavigate();

  return (
    <div className="rounded-lg border overflow-x-auto bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
          <tr>
            <th className="px-4 py-3 font-medium">Instance Name & Shape</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Compute (OCPU / RAM)</th>
            <th className="px-4 py-3 font-medium">Network (IPs)</th>
            <th className="px-4 py-3 font-medium">Region</th>
            <th className="px-4 py-3 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {instances.map((instance) => {
            const detailPath = `/oracle/instances/${encodeURIComponent(instance.tenancyId)}/${encodeURIComponent(instance.instanceId)}`;
            return (
              <tr key={`${instance.tenancyId}:${instance.instanceId}`} className="hover:bg-muted/20 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-sky-500/10 p-2 text-sky-500 shrink-0">
                      <Server className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => navigate(detailPath)}
                        className="font-semibold text-foreground hover:text-sky-500 truncate text-left block bg-transparent border-0 p-0 cursor-pointer"
                      >
                        {instance.displayName}
                      </button>
                      <span className="text-muted-foreground text-xs">{instance.shape}</span>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <InstanceStatusBadge status={instance.lifecycleState} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Cpu className="text-muted-foreground size-3.5" />
                      {instance.ocpus ?? '—'} OCPUs
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium">
                      <MemoryStick className="text-muted-foreground size-3.5" />
                      {instance.memoryInGBs ?? '—'} GB
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="space-y-1 text-xs">
                    {instance.publicIp && (
                      <div className="flex items-center gap-1 font-mono">
                        <span className="text-muted-foreground">Pub:</span>
                        <span>{instance.publicIp}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-5"
                          onClick={() => void copyToClipboard(instance.publicIp!, 'Public IP')}
                        >
                          <Copy className="size-3" />
                        </Button>
                      </div>
                    )}
                    {instance.privateIp && (
                      <div className="flex items-center gap-1 font-mono">
                        <span className="text-muted-foreground">Priv:</span>
                        <span>{instance.privateIp}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-5"
                          onClick={() => void copyToClipboard(instance.privateIp!, 'Private IP')}
                        >
                          <Copy className="size-3" />
                        </Button>
                      </div>
                    )}
                    {!instance.publicIp && !instance.privateIp && <span className="text-muted-foreground">—</span>}
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Globe2 className="size-3.5 text-teal-500" />
                    <span>{instance.region}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(detailPath)}
                    >
                      Manage
                      <ArrowUpRight className="size-3.5 ml-1" />
                    </Button>
                    <InstanceActions instance={instance} compact />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
