import { Stat } from '../../common/shared';
import type { CloudflareAccount } from '../types/account.types';

interface AccountStatsProps {
  accounts: CloudflareAccount[];
}

export function AccountStats({ accounts }: AccountStatsProps) {
  const twoFactorEnabled = accounts.filter(
    (account) => account.enforceTwoFactor === true
  ).length;

  const apiEnabled = accounts.filter(
    (account) => account.apiAccessEnabled === true
  ).length;

  const synchronized = accounts.filter((account) =>
    Boolean(account.syncedAt)
  ).length;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Stat label="Total Accounts" value={accounts.length} />
      <Stat label="2FA Enforced" value={twoFactorEnabled} />
      <Stat label="API Access Enabled" value={apiEnabled} />
      <Stat label="Synchronized" value={synchronized} />
    </div>
  );
}
