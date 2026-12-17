import {
    ArrowLeft,
    Server,
    RefreshCw,
    Loader2,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";

import AtlasCopyableId from "../../common/components/AtlasCopyableId";
import AtlasDeploymentTypeBadge from "../../common/components/AtlasDeploymentTypeBadge";
import AtlasProviderBadge from "../../common/components/AtlasProviderBadge";
import AtlasResourceStatusBadge from "../../common/components/AtlasResourceStatusBadge";
import AtlasSyncStatusBadge from "../../common/components/AtlasSyncStatusBadge";
import AtlasSyncButton from "../../common/components/AtlasSyncButton";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import type {
    AtlasClusterResponse,
} from "../types/atlasCluster.types";

interface AtlasClusterDetailsHeaderProps {
    cluster: AtlasClusterResponse;
    isRefreshing?: boolean;
    isSyncing?: boolean;
    isBusy?: boolean;
    syncDisabled?: boolean;
    onRefresh: () => void | Promise<void>;
    onSync: () => void | Promise<void>;
}

export default function AtlasClusterDetailsHeader({
    cluster,
    isRefreshing = false,
    isSyncing = false,
    isBusy = false,
    syncDisabled = false,
    onRefresh,
    onSync,
}: AtlasClusterDetailsHeaderProps) {

    const navigate = useNavigate();

    return (
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

            <div className="flex items-start gap-4">

                <Button
                    variant="outline"
                    size="icon"
                    aria-label="Back to clusters"
                    onClick={() =>
                        navigate(ATLAS_ROUTES.CLUSTERS)
                    }
                >
                    <ArrowLeft className="size-4" />
                </Button>

                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-emerald-500/10">

                    <Server className="size-6 text-emerald-600 dark:text-emerald-400" />

                </div>

                <div className="min-w-0 space-y-2">

                    <h1 className="break-words text-2xl font-semibold tracking-tight">
                        {cluster.clusterName}
                    </h1>

                    <div className="flex flex-wrap items-center gap-2">

                        <AtlasDeploymentTypeBadge
                            deploymentType={cluster.deploymentType}
                        />

                        <AtlasProviderBadge
                            provider={cluster.providerName}
                        />

                        <AtlasResourceStatusBadge
                            status={cluster.resourceStatus}
                        />

                        <AtlasSyncStatusBadge
                            status={
                                isSyncing
                                    ? "SYNCING"
                                    : cluster.syncStatus
                            }
                        />

                    </div>

                    <AtlasCopyableId
                        value={cluster.clusterId ?? cluster.id}
                        label={
                            cluster.clusterId
                                ? "Atlas Cluster ID"
                                : "Local Cluster ID"
                        }
                        maxLength={24}
                    />

                    <p className="text-sm text-muted-foreground">

                        {cluster.regionName || "Unknown region"}

                        {" · "}

                        {cluster.instanceSize || "Unknown instance"}

                        {" · MongoDB "}

                        {cluster.mongoDbVersion || "Unknown"}

                    </p>

                </div>

            </div>

            <div className="flex flex-wrap items-center gap-2">

                <Button
                    variant="outline"
                    disabled={isRefreshing}
                    onClick={() => void onRefresh()}
                >

                    {isRefreshing ? (
                        <Loader2 className="mr-2 size-4 animate-spin" />
                    ) : (
                        <RefreshCw className="mr-2 size-4" />
                    )}

                    Refresh

                </Button>

                <AtlasSyncButton
                    label="Synchronize"
                    isSyncing={isSyncing}
                    disabled={
                        isBusy
                        || syncDisabled
                        || cluster.syncStatus === "SYNCING"
                    }
                    onSync={onSync}
                />

            </div>

        </div>
    );
}
