import { useNavigate } from 'react-router-dom';
import { Globe, ArrowUpRight, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ZoneStatusBadge } from './ZoneStatusBadge';
import type { CloudflareZone } from '../types/zone.types';
import { copyToClipboard } from '../utils/zone.utils';

interface Props {
  zones: CloudflareZone[];
  accountNames: Map<string, string>;
}

export default function ZoneTable({ zones, accountNames }: Props) {
  const navigate = useNavigate();

  return (
    <div className="rounded-md border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
            <tr>
              <th className="px-3 py-2 font-medium">Domain Name</th>
              <th className="px-3 py-2 font-medium">Account</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Plan</th>
              <th className="px-3 py-2 font-medium">Zone ID</th>
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {zones.map((zone) => {
              const accountName = accountNames.get(zone.accountId) ?? zone.accountName ?? zone.accountId;
              const route = `/cloudflare/zones/${encodeURIComponent(zone.accountId)}/${encodeURIComponent(zone.zoneId)}`;

              return (
                <tr key={`${zone.accountId}:${zone.zoneId}`} className="hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-teal-500/10 p-1.5 text-teal-600 shrink-0">
                        <Globe className="size-4" />
                      </span>
                      <button
                        onClick={() => navigate(route)}
                        className="truncate text-left font-semibold hover:underline"
                      >
                        {zone.name}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs truncate max-w-[140px]" title={accountName}>
                    {accountName}
                  </td>
                  <td className="px-3 py-2">
                    <ZoneStatusBadge status={zone.status} paused={zone.paused} />
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant="secondary" className="text-xs">
                      {zone.planName ?? 'Unknown Plan'}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    <div className="flex items-center gap-1">
                      <span className="truncate max-w-[120px]" title={zone.zoneId}>
                        {zone.zoneId}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        onClick={() => copyToClipboard(zone.zoneId, 'Zone ID')}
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
