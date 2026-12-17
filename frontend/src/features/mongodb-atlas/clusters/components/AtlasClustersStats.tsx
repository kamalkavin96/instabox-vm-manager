import {
    Server,
    Layers,
    Cloud,
    Database,
    CheckCircle2,
    AlertCircle,
    PauseCircle,
    ShieldCheck,
} from "lucide-react";

import AtlasStatsCard from "../../common/components/AtlasStatsCard";

import type {
    AtlasClusterSummaryResponse,
} from "../types/atlasCluster.types";

interface AtlasClustersStatsProps {
    summary?: AtlasClusterSummaryResponse;
    isLoading?: boolean;
}

export default function AtlasClustersStats({
    summary,
    isLoading = false,
}: AtlasClustersStatsProps) {

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <AtlasStatsCard
                title="Total Clusters"
                value={summary?.totalClusters}
                icon={Server}
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Free Clusters"
                value={summary?.freeClusters}
                icon={Layers}
                tone="success"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Flex Clusters"
                value={summary?.flexClusters}
                icon={Cloud}
                tone="info"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Dedicated Clusters"
                value={summary?.dedicatedClusters}
                icon={Database}
                tone="purple"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Active Clusters"
                value={summary?.activeClusters}
                icon={CheckCircle2}
                tone="success"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Unavailable Clusters"
                value={summary?.unavailableClusters}
                icon={AlertCircle}
                tone="danger"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Paused Clusters"
                value={summary?.pausedClusters}
                icon={PauseCircle}
                tone="warning"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Backup Enabled"
                value={summary?.backupEnabledClusters}
                icon={ShieldCheck}
                tone="info"
                isLoading={isLoading}
            />

        </div>
    );
}
