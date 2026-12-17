import {
    Database,
    Star,
    CircleCheck,
    CircleX,
    Clock,
    Loader2,
} from "lucide-react";

import AtlasStatsCard from "../../common/components/AtlasStatsCard";

export interface AtlasConnectionsStatistics {
    total: number;
    defaultConnections: number;
    connected: number;
    failed: number;
    notTested: number;
    testing: number;
}

interface AtlasConnectionsStatsProps {
    statistics: AtlasConnectionsStatistics;
    isLoading?: boolean;
}

export default function AtlasConnectionsStats({
    statistics,
    isLoading = false,
}: AtlasConnectionsStatsProps) {

    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">

            <AtlasStatsCard
                title="Total Connections"
                value={statistics.total}
                icon={Database}
                tone="info"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Default"
                value={statistics.defaultConnections}
                icon={Star}
                tone="warning"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Last Test Passed"
                value={statistics.connected}
                icon={CircleCheck}
                tone="success"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Last Test Failed"
                value={statistics.failed}
                icon={CircleX}
                tone="danger"
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Not Tested"
                value={statistics.notTested}
                icon={Clock}
                isLoading={isLoading}
            />

            <AtlasStatsCard
                title="Testing"
                value={statistics.testing}
                icon={Loader2}
                tone="purple"
                isLoading={isLoading}
            />

        </div>
    );
}
