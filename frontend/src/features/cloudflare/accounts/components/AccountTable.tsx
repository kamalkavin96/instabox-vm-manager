import { useNavigate } from 'react-router-dom';
import { Cloud, ArrowUpRight, Copy, KeyRound, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AccountStatusBadge } from '../components/AccountStatusBadge';
import { SyncAccountButton } from '../components/SyncAccountButton';
import { EditAccountModal } from '../components/EditAccountModal';
import { DeleteAccountModal } from '../components/DeleteAccountModal';
import type { CloudflareAccount } from '../types/account.types';
import { copyToClipboard, formatAccountType, formatRelativeTime } from '../utils/account.utils';
import { useState } from 'react';

interface Props {
  accounts: CloudflareAccount[];
}

export default function AccountTable({ accounts }: Props) {
  const navigate = useNavigate();
  const [editAccount, setEditAccount] = useState<CloudflareAccount | null>(null);
  const [deleteAccount, setDeleteAccount] = useState<CloudflareAccount | null>(null);

  return (
    <>
      <div className="rounded-md border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground text-xs uppercase tracking-wider">
              <tr>
                <th className="px-3 py-2 font-medium">Account Name</th>
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium">2FA Status</th>
                <th className="px-3 py-2 font-medium">API Access</th>
                <th className="px-3 py-2 font-medium">Account ID</th>
                <th className="px-3 py-2 font-medium">Last Synced</th>
                <th className="px-3 py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {accounts.map((account) => {
                const openDetails = () => {
                  navigate(`/cloudflare/accounts/${encodeURIComponent(account.accountId)}`);
                };

                return (
                  <tr key={account.accountId} className="hover:bg-muted/30 transition-colors">
                    <td className="px-3 py-2 font-medium">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-orange-500/10 p-1.5 text-orange-500 shrink-0">
                          <Cloud className="size-4" />
                        </span>
                        <button
                          onClick={openDetails}
                          className="truncate text-left font-semibold hover:underline"
                        >
                          {account.name}
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant="secondary" className="text-xs">
                        {formatAccountType(account.type)}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">
                      <AccountStatusBadge
                        enabled={account.enforceTwoFactor}
                        enabledLabel="Enforced"
                        disabledLabel="Not enforced"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <AccountStatusBadge enabled={account.apiAccessEnabled} />
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">
                      <div className="flex items-center gap-1">
                        <span className="truncate max-w-[120px]" title={account.accountId}>
                          {account.accountId}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6"
                          onClick={() => copyToClipboard(account.accountId, 'Account ID')}
                        >
                          <Copy className="size-3" />
                        </Button>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground text-xs">
                      {formatRelativeTime(account.syncedAt)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <SyncAccountButton accountId={account.accountId} />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={openDetails}
                        >
                          Manage
                          <ArrowUpRight className="size-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          onClick={() => setEditAccount(account)}
                          title="Update Token"
                        >
                          <KeyRound className="size-3.5" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8 text-destructive"
                          onClick={() => setDeleteAccount(account)}
                          title="Remove Account"
                        >
                          <Trash2 className="size-3.5" />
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

      {editAccount && (
        <EditAccountModal
          account={editAccount}
          open={Boolean(editAccount)}
          onOpenChange={(open) => {
            if (!open) setEditAccount(null);
          }}
        />
      )}

      {deleteAccount && (
        <DeleteAccountModal
          account={deleteAccount}
          open={Boolean(deleteAccount)}
          onOpenChange={(open) => {
            if (!open) setDeleteAccount(null);
          }}
        />
      )}
    </>
  );
}
