import {
    Building2,
    CheckCircle2,
    AlertCircle,
    RefreshCw,
    FolderTree,
    Server,
    Database,
    Layers,
} from "lucide-react";

import AtlasStatsCard
    from "../../common/components/AtlasStatsCard";

import type {
    AtlasOrganizationSummaryResponse,
} from "../types/atlasOrganization.types";


interface AtlasOrganizationsStatsProps {
    summary?: AtlasOrganizationSummaryResponse;
    isLoading?: boolean;
}


export default function AtlasOrganizationsStats({
    summary,
    isLoading = false,
}: AtlasOrganizationsStatsProps) {

    return (

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <AtlasStatsCard
                title="Total Organizations"
                value={summary?.totalOrganizations}
                icon={Building2}
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Active Organizations"
                value={summary?.activeOrganizations}
                icon={CheckCircle2}
                tone="success"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Unavailable Organizations"
                value={summary?.unavailableOrganizations}
                icon={AlertCircle}
                tone="danger"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Synchronized"
                value={summary?.syncedOrganizations}
                icon={RefreshCw}
                tone="info"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Total Projects"
                value={summary?.totalProjects}
                icon={FolderTree}
                tone="purple"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Total Clusters"
                value={summary?.totalClusters}
                icon={Server}
                tone="success"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Free Clusters"
                value={summary?.freeClusters}
                icon={Layers}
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