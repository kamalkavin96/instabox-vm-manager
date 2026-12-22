import {
  Server,
  Layers,
  Cloud,
  Database,
  CheckCircle2,
  AlertCircle,
  PauseCircle,
  ShieldCheck,
} from 'lucide-react';

import { AtlasCompactStat } from '../../common/components/AtlasStatsCard';

import type { AtlasClusterSummaryResponse } from '../types/atlasCluster.types';

interface AtlasClustersStatsProps {
  summary?: AtlasClusterSummaryResponse;
  isLoading?: boolean;
}

export default function AtlasClustersStats({
  summary,
  isLoading = false,
}: AtlasClustersStatsProps) {
  return (
    <div className="@container">
      <div
        className="grid grid-cols-2 gap-2 @[40rem]:grid-cols-4
          @[76rem]:grid-cols-8"
      >
        <AtlasCompactStat
          title="Total"
          value={summary?.totalClusters}
          icon={Server}
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Free"
          value={summary?.freeClusters}
          icon={Layers}
          tone="success"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Flex"
          value={summary?.flexClusters}
          icon={Cloud}
          tone="info"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Dedicated"
          value={summary?.dedicatedClusters}
          icon={Database}
          tone="purple"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Active"
          value={summary?.activeClusters}
          icon={CheckCircle2}
          tone="success"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Unavailable"
          value={summary?.unavailableClusters}
          icon={AlertCircle}
          tone="danger"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Paused"
          value={summary?.pausedClusters}
          icon={PauseCircle}
          tone="warning"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Backup Enabled"
          value={summary?.backupEnabledClusters}
          icon={ShieldCheck}
          tone="info"
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
