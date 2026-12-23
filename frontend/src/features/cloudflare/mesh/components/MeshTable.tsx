import { useNavigate } from 'react-router-dom';
import { Waypoints, ArrowUpRight, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MeshStatusBadge } from './MeshStatusBadge';
import type { CloudflareMeshNode } from '../types/mesh.types';
import { copyToClipboard } from '../../accounts/utils/account.utils';

interface Props {
  nodes: CloudflareMeshNode[];
  accounts: Array<{ accountId: string; name: string }>;
}

export default function MeshTable({ nodes, accounts }: Props) {
  const navigate = useNavigate();

  return (
    <div className="rounded-md border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-2 font-medium">Node Name</th>
              <th className="px-3 py-2 font-medium">Account</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Connector Type</th>
              <th className="px-3 py-2 font-medium">Node ID</th>
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {nodes.map((node) => {
              const accountName =
                accounts.find((a) => a.accountId === node.accountId)?.name ??
                node.accountId;
              const route = `/cloudflare/mesh/${encodeURIComponent(node.accountId)}/${encodeURIComponent(node.nodeId)}`;

              return (
                <tr key={`${node.accountId}:${node.nodeId}`} className="hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-violet-500/10 p-1.5 text-violet-600 shrink-0">
                        <Waypoints className="size-4" />
                      </span>
                      <button
                        onClick={() => navigate(route)}
                        className="truncate text-left font-semibold hover:underline"
                      >
                        {node.name}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs truncate max-w-[140px]" title={accountName}>
                    {accountName}
                  </td>
                  <td className="px-3 py-2">
                    <MeshStatusBadge status={node.status} />
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant="secondary" className="text-xs">
                      {node.tunnelType || 'Tunnel'}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    <div className="flex items-center gap-1">
                      <span className="truncate max-w-[120px]" title={node.nodeId}>
                        {node.nodeId}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        onClick={() => copyToClipboard(node.nodeId, 'Node ID')}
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
