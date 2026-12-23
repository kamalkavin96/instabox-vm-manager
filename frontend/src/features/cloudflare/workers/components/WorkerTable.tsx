import { useNavigate } from 'react-router-dom';
import { Code2, ArrowUpRight, Copy, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { CloudflareWorker } from '../types/worker.types';
import { copyToClipboard } from '../utils/worker.utils';

interface Props {
  workers: CloudflareWorker[];
  accountNames: Map<string, string>;
}

export default function WorkerTable({ workers, accountNames }: Props) {
  const navigate = useNavigate();

  return (
    <div className="rounded-md border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-2 font-medium">Worker Name</th>
              <th className="px-3 py-2 font-medium">Account</th>
              <th className="px-3 py-2 font-medium">Observability</th>
              <th className="px-3 py-2 font-medium">Subdomain</th>
              <th className="px-3 py-2 font-medium">Worker ID</th>
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {workers.map((worker) => {
              const accountName = accountNames.get(worker.accountId) ?? worker.accountId;
              const route = `/cloudflare/workers/${encodeURIComponent(worker.accountId)}/${encodeURIComponent(worker.workerId)}`;

              return (
                <tr key={`${worker.accountId}:${worker.workerId}`} className="hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-orange-500/10 p-1.5 text-orange-500 shrink-0">
                        <Code2 className="size-4" />
                      </span>
                      <button
                        onClick={() => navigate(route)}
                        className="truncate text-left font-semibold hover:underline"
                      >
                        {worker.name}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs truncate max-w-[140px]" title={accountName}>
                    {accountName}
                  </td>
                  <td className="px-3 py-2">
                    {worker.observabilityEnabled ? (
                      <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 text-xs">
                        <Activity className="mr-1 size-3" /> Enabled
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground text-xs">Disabled</Badge>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {worker.subdomainEnabled ? (
                      <Badge variant="secondary" className="text-xs">Active</Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    <div className="flex items-center gap-1">
                      <span className="truncate max-w-[120px]" title={worker.workerId}>
                        {worker.workerId}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        onClick={() => copyToClipboard(worker.workerId, 'Worker ID')}
                      >
                        <Copy className="size-3" />
                      </Button>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(route)}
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
