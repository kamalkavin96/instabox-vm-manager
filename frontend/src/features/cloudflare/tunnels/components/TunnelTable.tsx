import { useNavigate } from 'react-router-dom';
import { Network, ArrowUpRight, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TunnelStatusBadge } from './TunnelStatusBadge';
import type { CloudflareTunnel } from '../types/tunnel.types';
import { copyToClipboard, formatConfigSource } from '../utils/tunnel.utils';

interface Props {
  tunnels: CloudflareTunnel[];
  accountNames: Map<string, string>;
}

export default function TunnelTable({ tunnels, accountNames }: Props) {
  const navigate = useNavigate();

  return (
    <div className="rounded-md border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-2 font-medium">Tunnel Name</th>
              <th className="px-3 py-2 font-medium">Account</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Config Source</th>
              <th className="px-3 py-2 font-medium">Tunnel ID</th>
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {tunnels.map((tunnel) => {
              const accountName = accountNames.get(tunnel.accountId) ?? tunnel.accountId;
              const route = `/cloudflare/tunnels/${encodeURIComponent(tunnel.accountId)}/${encodeURIComponent(tunnel.tunnelId)}`;

              return (
                <tr key={`${tunnel.accountId}:${tunnel.tunnelId}`} className="hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-blue-500/10 p-1.5 text-blue-500 shrink-0">
                        <Network className="size-4" />
                      </span>
                      <button
                        onClick={() => navigate(route)}
                        className="truncate text-left font-semibold hover:underline"
                      >
                        {tunnel.name}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs truncate max-w-[140px]" title={accountName}>
                    {accountName}
                  </td>
                  <td className="px-3 py-2">
                    <TunnelStatusBadge status={tunnel.status} />
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant="outline" className="text-xs">
                      {formatConfigSource(tunnel.configSource)}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    <div className="flex items-center gap-1">
                      <span className="truncate max-w-[120px]" title={tunnel.tunnelId}>
                        {tunnel.tunnelId}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        onClick={() => copyToClipboard(tunnel.tunnelId, 'Tunnel ID')}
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
