import {
    RefreshCw,
    Trash2,
    Loader2,
    AlertTriangle,
    Settings,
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
    AtlasOrganizationResponse,
} from "../types/atlasOrganization.types";

interface AtlasOrganizationManagementTabProps {
    organization: AtlasOrganizationResponse;
    isBusy?: boolean;
    isSyncing?: boolean;
    syncDisabled?: boolean;
    deleteDisabled?: boolean;
    onSync: () => void | Promise<void>;
    onDelete: () => void;
}

export default function AtlasOrganizationManagementTab({
    organization,
    isBusy = false,
    isSyncing = false,
    syncDisabled = false,
    deleteDisabled = false,
    onSync,
    onDelete,
}: AtlasOrganizationManagementTabProps) {

    const isLocked =
        isBusy || organization.syncStatus === "SYNCING";

    return (
        <div className="space-y-6">

            <Card>

                <CardHeader>

                    <CardTitle>
                        Resource Synchronization
                    </CardTitle>

                    <CardDescription>

                        Synchronize this organization and its accessible
                        projects and clusters.

                    </CardDescription>

                </CardHeader>

                <CardContent className="space-y-4">

                    <div className="flex flex-wrap items-center justify-between gap-4">

                        <div className="space-y-2">

                            <AtlasSyncStatusBadge
                                status={
                                    isSyncing
                                        ? "SYNCING"
                                        : organization.syncStatus
                                }
                            />

                            <p className="text-xs text-muted-foreground">

                                Last synchronized: {
                                    formatAtlasDateTime(
                                        organization.syncedAt,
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

                            Synchronize Organization

                        </Button>

                    </div>

                    {syncDisabled && (

                        <p className="text-xs text-muted-foreground">

                            Synchronization requires an available,
                            enabled parent account that is not currently
                            synchronizing.

                        </p>

                    )}

                </CardContent>

            </Card>

            <AtlasPendingFeature
                title="Remote Organization Management"
                description="Perform organization-level management operations using the MongoDB Atlas Administration API."
                icon={Settings}
                features={[
                    "Create Project",
                    "Rename Organization",
                    "Manage Organization Users",
                    "Remote Organization Deletion",
                ]}
            />

            <Card className="border-destructive/30">

                <CardHeader>

                    <CardTitle className="text-destructive">
                        Danger Zone
                    </CardTitle>

                    <CardDescription>
                        Remove imported organization data from Cloud Manager.
                    </CardDescription>

                </CardHeader>

                <CardContent className="space-y-4">

                    <Alert variant="destructive">

                        <AlertTriangle className="size-4" />

                        <AlertDescription>

                            Removing this organization also removes its
                            locally imported projects, clusters and saved
                            database connection profiles.

                            {" "}The parent account and actual MongoDB
                            Atlas resources remain unchanged.

                            {" "}Future synchronization may rediscover
                            the organization, but deleted connection
                            profiles will not be restored automatically.

                        </AlertDescription>

                    </Alert>

                    <div className="flex flex-wrap items-center justify-between gap-4">

                        <div className="space-y-1">

                            <p className="text-sm font-medium">
                                Remove Organization Locally
                            </p>

                            <p className="text-xs text-muted-foreground">
                                This local deletion cannot be undone.
                            </p>

                        </div>

                        <Button
                            variant="destructive"
                            disabled={isLocked || deleteDisabled}
                            onClick={onDelete}
                        >

                            <Trash2 className="mr-2 size-4" />

                            Remove Organization

                        </Button>

                    </div>

                </CardContent>

            </Card>

        </div>
    );
}
