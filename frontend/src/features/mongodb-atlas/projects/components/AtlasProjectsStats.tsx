import {
    FolderTree,
    CheckCircle2,
    AlertCircle,
    RefreshCw,
    Server,
    Layers,
    Database,
    Cloud,
} from "lucide-react";

import AtlasStatsCard
    from "../../common/components/AtlasStatsCard";

import type {
    AtlasProjectSummaryResponse,
} from "../types/atlasProject.types";

interface AtlasProjectsStatsProps {
    summary?: AtlasProjectSummaryResponse;
    isLoading?: boolean;
}

export default function AtlasProjectsStats({
    summary,
    isLoading = false,
}: AtlasProjectsStatsProps) {

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <AtlasStatsCard
                title="Total Projects"
                value={summary?.totalProjects}
                icon={FolderTree}
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Active Projects"
                value={summary?.activeProjects}
                icon={CheckCircle2}
                tone="success"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Unavailable Projects"
                value={summary?.unavailableProjects}
                icon={AlertCircle}
                tone="danger"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Synchronized"
                value={summary?.syncedProjects}
                icon={RefreshCw}
                tone="info"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Total Clusters"
                value={summary?.totalClusters}
                icon={Server}
                tone="purple"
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
                title="Dedicated Clusters"
                value={summary?.dedicatedClusters}
                icon={Cloud}
                tone="info"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Connections"
                value={summary?.totalConnections}
                icon={Database}
                tone="orange"
                isLoading={isLoading}
            />

        </div>
    );
}