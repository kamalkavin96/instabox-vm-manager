import {
    RefreshCw,
    Trash2,
    Loader2,
    AlertTriangle,
    Server,
} from "lucide-react";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import { Button } from "@/components/ui/button";

import AtlasSyncStatusBadge from "../../common/components/AtlasSyncStatusBadge";
import AtlasPendingFeature from "../../common/components/AtlasPendingFeature";

import {
    formatAtlasDateTime,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasClusterResponse,
} from "../types/atlasCluster.types";

interface AtlasClusterManagementTabProps {
    cluster: AtlasClusterResponse;
    isBusy?: boolean;
    isSyncing?: boolean;
    syncDisabled?: boolean;
    deleteDisabled?: boolean;
    onSync: () => void | Promise<void>;
    onDelete: () => void;
}

export default function AtlasClusterManagementTab({
    cluster,
    isBusy = false,
    isSyncing = false,
    syncDisabled = false,
    deleteDisabled = false,
    onSync,
    onDelete,
}: AtlasClusterManagementTabProps) {

    const isLocked =
        isBusy || cluster.syncStatus === "SYNCING";

    return (
        <div className="space-y-6">

            {/* SYNCHRONIZATION */}

            <Card>

                <CardHeader>

                    <CardTitle>
                        Resource Synchronization
                    </CardTitle>

                    <CardDescription>

                        Refresh cluster metadata and configuration
                        from MongoDB Atlas.

                    </CardDescription>

                </CardHeader>

                <CardContent className="space-y-4">

                    <div className="flex flex-wrap items-center justify-between gap-4">

                        <div className="space-y-2">

                            <AtlasSyncStatusBadge
                                status={
                                    isSyncing
                                        ? "SYNCING"
                                        : cluster.syncStatus
                                }
                            />

                            <p className="text-xs text-muted-foreground">

                                Last synchronized: {
                                    formatAtlasDateTime(cluster.syncedAt)
                                }

                            </p>

                        </div>

                        <Button
                            disabled={isLocked || syncDisabled}
                            onClick={() => void onSync()}
                        >

                            {isSyncing ? (

                                <Loader2 className="mr-2 size-4 animate-spin" />

                            ) : (

                                <RefreshCw className="mr-2 size-4" />

                            )}

                            Synchronize Cluster

                        </Button>

                    </div>

                    {syncDisabled && (

                        <p className="text-xs text-muted-foreground">

                            Synchronization requires an enabled parent
                            account and available parent resources
                            with no active ancestor synchronization.

                        </p>

                    )}

                </CardContent>

            </Card>

            {/* REMOTE MANAGEMENT */}

            <AtlasPendingFeature
                title="Remote Cluster Management"
                description="Manage actual Atlas deployments. Supported operations will depend on deployment type and permissions."
                icon={Server}
                features={[
                    "Pause Cluster",
                    "Resume Cluster",
                    "Modify Configuration",
                    "Upgrade Deployment",
                    "Remote Cluster Deletion",
                ]}
            />

            {/* LOCAL DELETION */}

            <Card className="border-destructive/30">

                <CardHeader>

                    <CardTitle className="text-destructive">
                        Danger Zone
                    </CardTitle>

                    <CardDescription>

                        Permanently remove locally imported cluster data.

                    </CardDescription>

                </CardHeader>

                <CardContent className="space-y-4">

                    <Alert variant="destructive">

                        <AlertTriangle className="size-4" />

                        <AlertDescription>

                            Removing this cluster deletes its local
                            record and saved database connection profiles.

                            {" "}The actual MongoDB Atlas cluster,
                            databases, collections and documents
                            remain unchanged.

                            {" "}Future synchronization may rediscover
                            the cluster, but saved connection profiles
                            will not be restored automatically.

                        </AlertDescription>

                    </Alert>

                    <div className="flex flex-wrap items-center justify-between gap-4">

                        <div className="space-y-1">

                            <p className="text-sm font-medium">
                                Remove Cluster Locally
                            </p>

                            <p className="text-xs text-muted-foreground">

                                This local operation cannot be undone.

                            </p>

                        </div>

                        <Button
                            variant="destructive"
                            disabled={isLocked || deleteDisabled}
                            onClick={onDelete}
                        >

                            <Trash2 className="mr-2 size-4" />

                            Remove Cluster

                        </Button>

                    </div>

                </CardContent>

            </Card>

        </div>
    );
}
