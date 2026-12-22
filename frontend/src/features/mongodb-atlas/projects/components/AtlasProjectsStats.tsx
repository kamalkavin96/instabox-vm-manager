import {
  FolderTree,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Server,
  Layers,
  Database,
  Cloud,
} from 'lucide-react';

import { AtlasCompactStat } from '../../common/components/AtlasStatsCard';

import type { AtlasProjectSummaryResponse } from '../types/atlasProject.types';

interface AtlasProjectsStatsProps {
  summary?: AtlasProjectSummaryResponse;
  isLoading?: boolean;
}

export default function AtlasProjectsStats({
  summary,
  isLoading = false,
}: AtlasProjectsStatsProps) {
  return (
    <div className="@container">
      <div
        className="grid grid-cols-2 gap-2 @[40rem]:grid-cols-4
          @[76rem]:grid-cols-8"
      >
        <AtlasCompactStat
          title="Total"
          value={summary?.totalProjects}
          icon={FolderTree}
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Active"
          value={summary?.activeProjects}
          icon={CheckCircle2}
          tone="success"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Unavailable"
          value={summary?.unavailableProjects}
          icon={AlertCircle}
          tone="danger"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Synchronized"
          value={summary?.syncedProjects}
          icon={RefreshCw}
          tone="info"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Total Clusters"
          value={summary?.totalClusters}
          icon={Server}
          tone="purple"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Free Clusters"
          value={summary?.freeClusters}
          icon={Layers}
          tone="success"
          isLoading={isLoading}
        />

        <AtlasCompactStat
          title="Dedicated Clusters"
          value={summary?.dedicatedClusters}
          icon={Cloud}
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
