import {
  Users,
  UserCheck,
  UserX,
  KeyRound,
  ShieldCheck,
  CircleAlert,
} from 'lucide-react';

import type { AtlasAccountSummaryResponse } from '../types/atlasAccount.types';

import { AtlasCompactStat } from '../../common/components/AtlasStatsCard';

interface AtlasAccountsStatsProps {
  summary?: AtlasAccountSummaryResponse;
  isLoading?: boolean;
}

export default function AtlasAccountsStats({
  summary,
  isLoading = false,
}: AtlasAccountsStatsProps) {
  return (
    <div className="@container">
      <div
        className="grid grid-cols-2 gap-2 @[30rem]:grid-cols-3
          @[60rem]:grid-cols-6"
      >
        <AtlasCompactStat
          title="Total"
          value={summary?.totalAccounts?.toLocaleString('en-IN')}
          icon={Users}
          tone="info"
          isLoading={isLoading}
        />
        <AtlasCompactStat
          title="Active"
          value={summary?.activeAccounts?.toLocaleString('en-IN')}
          icon={UserCheck}
          tone="success"
          isLoading={isLoading}
        />
        <AtlasCompactStat
          title="Disabled"
          value={summary?.disabledAccounts?.toLocaleString('en-IN')}
          icon={UserX}
          tone="default"
          isLoading={isLoading}
        />
        <AtlasCompactStat
          title="API keys"
          value={summary?.apiKeyAccounts?.toLocaleString('en-IN')}
          icon={KeyRound}
          tone="purple"
          isLoading={isLoading}
        />
        <AtlasCompactStat
          title="Service accounts"
          value={summary?.serviceAccounts?.toLocaleString('en-IN')}
          icon={ShieldCheck}
          tone="info"
          isLoading={isLoading}
        />
        <AtlasCompactStat
          title="Invalid credentials"
          value={summary?.invalidCredentialAccounts?.toLocaleString('en-IN')}
          icon={CircleAlert}
          tone="danger"
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
