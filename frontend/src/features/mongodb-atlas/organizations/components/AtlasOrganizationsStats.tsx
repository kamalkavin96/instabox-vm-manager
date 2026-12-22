import {
  Building2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  FolderTree,
  Server,
  Database,
  Layers,
} from 'lucide-react';

import { AtlasCompactStat } from '../../common/components/AtlasStatsCard';

import type { AtlasOrganizationSummaryResponse } from '../types/atlasOrganization.types';

interface AtlasOrganizationsStatsProps {
  summary?: AtlasOrganizationSummaryResponse;
  isLoading?: boolean;
}

export default function AtlasOrganizationsStats({
  summary,
  isLoading = false,
}: AtlasOrganizationsStatsProps) {
  return (
    <div className="@container">
      <div
        className="grid grid-cols-2 gap-2 @[40rem]:grid-cols-4
          @[76rem]:grid-cols-8"
      >
        <AtlasCompactStat
          title="Total"
          value={summary?.totalOrganizations}
          icon={Building2}
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Active"
          value={summary?.activeOrganizations}
          icon={CheckCircle2}
          tone="success"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Unavailable"
          value={summary?.unavailableOrganizations}
          icon={AlertCircle}
          tone="danger"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Synchronized"
          value={summary?.syncedOrganizations}
          icon={RefreshCw}
          tone="info"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Total Projects"
          value={summary?.totalProjects}
          icon={FolderTree}
          tone="purple"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Total Clusters"
          value={summary?.totalClusters}
          icon={Server}
          tone="success"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Free Clusters"
          value={summary?.freeClusters}
          icon={Layers}
          tone="info"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Connections"
          value={summary?.totalConnections}
          icon={Database}
          tone="orange"
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
