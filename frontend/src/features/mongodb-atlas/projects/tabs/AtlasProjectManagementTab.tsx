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

import { Button } from "@/components/ui/button";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasSyncStatusBadge from "../../common/components/AtlasSyncStatusBadge";
import AtlasPendingFeature from "../../common/components/AtlasPendingFeature";

import {
    formatAtlasDateTime,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasProjectResponse,
} from "../types/atlasProject.types";

interface AtlasProjectManagementTabProps {
    project: AtlasProjectResponse;
    isBusy?: boolean;
    isSyncing?: boolean;
    syncDisabled?: boolean;
    deleteDisabled?: boolean;
    onSync: () => void | Promise<void>;
    onDelete: () => void;
}

export default function AtlasProjectManagementTab({
    project,
    isBusy = false,
    isSyncing = false,
    syncDisabled = false,
    deleteDisabled = false,
    onSync,
    onDelete,
}: AtlasProjectManagementTabProps) {

    const isLocked =
        isBusy || project.syncStatus === "SYNCING";

    return (
        <div className="space-y-6">

            {/* SYNCHRONIZATION */}

            <Card>

                <CardHeader>

                    <CardTitle>
                        Resource Synchronization
                    </CardTitle>

                    <CardDescription>

                        Synchronize this project and its accessible
                        MongoDB Atlas clusters.

                    </CardDescription>

                </CardHeader>

                <CardContent className="space-y-4">

                    <div className="flex flex-wrap items-center justify-between gap-4">

                        <div className="space-y-2">

                            <AtlasSyncStatusBadge
                                status={
                                    isSyncing
                                        ? "SYNCING"
                                        : project.syncStatus
                                }
                            />

                            <p className="text-xs text-muted-foreground">

                                Last synchronized: {
                                    formatAtlasDateTime(
                                        project.syncedAt,
                                    )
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

                            Synchronize Project

                        </Button>

                    </div>

                    {syncDisabled && (

                        <p className="text-xs text-muted-foreground">

                            Synchronization requires an available parent
                            organization and an enabled parent account
                            with no active ancestor synchronization.

                        </p>

                    )}

                </CardContent>

            </Card>

            {/* REMOTE OPERATIONS */}

            <AtlasPendingFeature
                title="Remote Project Management"
                description="Perform project-level management operations through MongoDB Atlas Administration APIs."
                icon={Server}
                features={[
                    "Create Cluster",
                    "Rename Project",
                    "Manage Project Settings",
                    "Remote Project Deletion",
                ]}
            />

            {/* LOCAL DELETION */}

            <Card className="border-destructive/30">

                <CardHeader>

                    <CardTitle className="text-destructive">
                        Danger Zone
                    </CardTitle>

                    <CardDescription>
                        Permanently remove imported project information.
                    </CardDescription>

                </CardHeader>

                <CardContent className="space-y-4">

                    <Alert variant="destructive">

                        <AlertTriangle className="size-4" />

                        <AlertDescription>

                            Removing this project deletes its locally
                            imported clusters and saved database
                            connection profiles.

                            {" "}The parent organization, parent account
                            and actual MongoDB Atlas resources remain
                            unchanged.

                            {" "}Future synchronization may rediscover
                            the project, but manually saved connection
                            profiles will not be restored automatically.

                        </AlertDescription>

                    </Alert>

                    <div className="flex flex-wrap items-center justify-between gap-4">

                        <div className="space-y-1">

                            <p className="text-sm font-medium">
                                Remove Project Locally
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

                            Remove Project

                        </Button>

                    </div>

                </CardContent>

            </Card>

        </div>
    );
}
