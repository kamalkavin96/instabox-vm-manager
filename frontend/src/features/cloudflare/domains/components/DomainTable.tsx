import { useNavigate } from 'react-router-dom';
import { Globe2, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DomainStatusBadge } from './DomainStatusBadge';
import type { CloudflareDomain } from '../types/domain.types';
import { getDaysUntilExpiry } from '../utils/domain.utils';

interface Props {
  domains: CloudflareDomain[];
  accounts: Array<{ accountId: string; name: string }>;
}

export default function DomainTable({ domains, accounts }: Props) {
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
              <th className="px-3 py-2 font-medium">Auto Renew</th>
              <th className="px-3 py-2 font-medium">Lock</th>
              <th className="px-3 py-2 font-medium">Expires</th>
              <th className="px-3 py-2 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm">
            {domains.map((domain) => {
              const accountName =
                accounts.find((a) => a.accountId === domain.accountId)?.name ??
                domain.accountId;
              const route = `/cloudflare/domains/${encodeURIComponent(domain.accountId)}/${encodeURIComponent(domain.domainName)}`;
              const days = getDaysUntilExpiry(domain.domainExpiresAt);

              return (
                <tr key={`${domain.accountId}:${domain.domainName}`} className="hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2 font-medium">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-cyan-500/10 p-1.5 text-cyan-600 shrink-0">
                        <Globe2 className="size-4" />
                      </span>
                      <button
                        onClick={() => navigate(route)}
                        className="truncate text-left font-semibold hover:underline"
                      >
                        {domain.domainName}
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground text-xs truncate max-w-[140px]" title={accountName}>
                    {accountName}
                  </td>
                  <td className="px-3 py-2">
                    <DomainStatusBadge status={domain.status} />
                  </td>
                  <td className="px-3 py-2">
                    {domain.autoRenew ? (
                      <Badge variant="secondary" className="text-xs">Enabled</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-muted-foreground">Disabled</Badge>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {domain.locked ? (
                      <Badge variant="outline" className="text-xs text-emerald-600">Locked</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-amber-600">Unlocked</Badge>
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs tabular-nums">
                    {days !== null ? `${days} days` : '—'}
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
