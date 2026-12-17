import {
    Server,
    Database,
    HardDrive,
    Cloud,
    GitBranch,
} from "lucide-react";

import { Link } from "react-router-dom";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";

import AtlasStatsCard from "../../common/components/AtlasStatsCard";
import AtlasDetailField from "../../common/components/AtlasDetailField";
import AtlasCopyableId from "../../common/components/AtlasCopyableId";
import AtlasDeploymentTypeBadge from "../../common/components/AtlasDeploymentTypeBadge";
import AtlasProviderBadge from "../../common/components/AtlasProviderBadge";
import AtlasResourceStatusBadge from "../../common/components/AtlasResourceStatusBadge";
import AtlasSyncStatusBadge from "../../common/components/AtlasSyncStatusBadge";
import AtlasBadge from "../../common/components/AtlasBadge";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import {
    formatAtlasDateTime,
    formatAtlasStorage,
    formatAtlasEnum,
    formatAtlasBoolean,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasAccountResponse,
} from "../../accounts/types/atlasAccount.types";

import type {
    AtlasOrganizationResponse,
} from "../../organizations/types/atlasOrganization.types";

import type {
    AtlasProjectResponse,
} from "../../projects/types/atlasProject.types";

import type {
    AtlasClusterResponse,
    AtlasClusterSummaryResponse,
} from "../types/atlasCluster.types";

interface AtlasClusterOverviewTabProps {
    cluster: AtlasClusterResponse;
    account?: AtlasAccountResponse | undefined;
    organization?: AtlasOrganizationResponse | undefined;
    project?: AtlasProjectResponse | undefined;
    summary?: AtlasClusterSummaryResponse | undefined;
    isLoading?: boolean;
}

export default function AtlasClusterOverviewTab({
    cluster,
    account,
    organization,
    project,
    summary,
    isLoading = false,
}: AtlasClusterOverviewTabProps) {

    return (
        <div className="space-y-6">

            {/* STATISTICS */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <AtlasStatsCard
                    title="Instance Size"
                    value={cluster.instanceSize || "Unknown"}
                    icon={Server}
                    tone="info"
                />

                <AtlasStatsCard
                    title="Storage"
                    value={formatAtlasStorage(cluster.diskSizeGb)}
                    icon={HardDrive}
                    tone="purple"
                />

                <AtlasStatsCard
                    title="MongoDB Version"
                    value={cluster.mongoDbVersion || "Unknown"}
                    icon={Database}
                    tone="success"
                />

                <AtlasStatsCard
                    title="Saved Connections"
                    value={summary?.totalConnections}
                    icon={GitBranch}
                    isLoading={isLoading}
                />

            </div>

            <div className="grid gap-4 lg:grid-cols-2">

                {/* CLUSTER INFORMATION */}

                <Card>

                    <CardHeader>

                        <CardTitle>
                            Cluster Information
                        </CardTitle>

                        <CardDescription>
                            Imported MongoDB Atlas deployment.
                        </CardDescription>

                    </CardHeader>

                    <CardContent>

                        <dl className="grid gap-5 sm:grid-cols-2">

                            <AtlasDetailField label="Cluster Name">
                                {cluster.clusterName}
                            </AtlasDetailField>

                            <AtlasDetailField label="Deployment Type">

                                <AtlasDeploymentTypeBadge
                                    deploymentType={cluster.deploymentType}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Cluster Type">

                                {formatAtlasEnum(cluster.clusterType)}

                            </AtlasDetailField>

                            <AtlasDetailField label="Atlas Cluster ID">

                                <AtlasCopyableId
                                    value={cluster.clusterId}
                                    maxLength={18}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Local Cluster ID">

                                <AtlasCopyableId
                                    value={cluster.id}
                                    maxLength={18}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Resource Status">

                                <AtlasResourceStatusBadge
                                    status={cluster.resourceStatus}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Imported At">

                                {formatAtlasDateTime(cluster.createdAt)}

                            </AtlasDetailField>

                            <AtlasDetailField label="Updated At">

                                {formatAtlasDateTime(cluster.updatedAt)}

                            </AtlasDetailField>

                        </dl>

                    </CardContent>

                </Card>

                {/* INFRASTRUCTURE */}

                <Card>

                    <CardHeader>

                        <CardTitle className="flex items-center gap-2">

                            <Cloud className="size-4 text-muted-foreground" />

                            Infrastructure

                        </CardTitle>

                        <CardDescription>
                            Last imported infrastructure configuration.
                        </CardDescription>

                    </CardHeader>

                    <CardContent>

                        <dl className="grid gap-5 sm:grid-cols-2">

                            <AtlasDetailField label="Cloud Provider">

                                <AtlasProviderBadge
                                    provider={cluster.providerName}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Region">

                                {cluster.regionName || "Unknown"}

                            </AtlasDetailField>

                            <AtlasDetailField label="Instance Size">

                                {cluster.instanceSize || "Unknown"}

                            </AtlasDetailField>

                            <AtlasDetailField label="Disk Size">

                                {formatAtlasStorage(cluster.diskSizeGb)}

                            </AtlasDetailField>

                            <AtlasDetailField label="MongoDB Version">

                                {cluster.mongoDbVersion || "Unknown"}

                            </AtlasDetailField>

                            <AtlasDetailField label="Major Version">

                                {cluster.mongoDbMajorVersion || "Unknown"}

                            </AtlasDetailField>

                            <AtlasDetailField label="Cluster State">

                                <AtlasBadge
                                    tone={
                                        cluster.stateName === "IDLE"
                                            ? "success"
                                            : "neutral"
                                    }
                                >
                                    {formatAtlasEnum(cluster.stateName)}
                                </AtlasBadge>

                            </AtlasDetailField>

                            <AtlasDetailField label="Paused">

                                {formatAtlasBoolean(
                                    cluster.paused,
                                    "Paused",
                                    "Not paused",
                                )}

                            </AtlasDetailField>

                        </dl>

                    </CardContent>

                </Card>

            </div>

            {/* RESOURCE HIERARCHY */}

            <Card>

                <CardHeader>

                    <CardTitle>
                        Resource Hierarchy
                    </CardTitle>

                    <CardDescription>
                        Parent resources associated with this cluster.
                    </CardDescription>

                </CardHeader>

                <CardContent>

                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">

                        <Link
                            className="flex-1 rounded-lg border p-4 transition-colors hover:bg-muted"
                            to={ATLAS_ROUTES.ACCOUNT_DETAILS(
                                cluster.accountId,
                            )}
                        >

                            <p className="text-xs text-muted-foreground">
                                Account
                            </p>

                            <p className="mt-1 break-words font-medium">
                                {account?.accountName || "View Account"}
                            </p>

                        </Link>

                        <span className="hidden text-muted-foreground lg:block">
                            →
                        </span>

                        <Link
                            className="flex-1 rounded-lg border p-4 transition-colors hover:bg-muted"
                            to={ATLAS_ROUTES.ORGANIZATION_DETAILS(
                                cluster.organizationId,
                            )}
                        >

                            <p className="text-xs text-muted-foreground">
                                Organization
                            </p>

                            <p className="mt-1 break-words font-medium">

                                {organization?.organizationName
                                    || "View Organization"}

                            </p>

                        </Link>

                        <span className="hidden text-muted-foreground lg:block">
                            →
                        </span>

                        <Link
                            className="flex-1 rounded-lg border p-4 transition-colors hover:bg-muted"
                            to={ATLAS_ROUTES.PROJECT_DETAILS(
                                cluster.projectId,
                            )}
                        >

                            <p className="text-xs text-muted-foreground">
                                Project
                            </p>

                            <p className="mt-1 break-words font-medium">

                                {project?.projectName || "View Project"}

                            </p>

                        </Link>

                        <span className="hidden text-muted-foreground lg:block">
                            →
                        </span>

                        <div className="flex-1 rounded-lg border border-primary/30 bg-primary/5 p-4">

                            <p className="text-xs text-muted-foreground">
                                Cluster
                            </p>

                            <p className="mt-1 break-words font-medium">
                                {cluster.clusterName}
                            </p>

                        </div>

                    </div>

                </CardContent>

            </Card>

            <div className="grid gap-4 lg:grid-cols-2">

                {/* SYNCHRONIZATION */}

                <Card>

                    <CardHeader>

                        <CardTitle>
                            Synchronization
                        </CardTitle>

                    </CardHeader>

                    <CardContent>

                        <dl className="grid gap-5 sm:grid-cols-2">

                            <AtlasDetailField label="Sync Status">

                                <AtlasSyncStatusBadge
                                    status={cluster.syncStatus}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Last Synchronized">

                                {formatAtlasDateTime(cluster.syncedAt)}

                            </AtlasDetailField>

                        </dl>

                        {cluster.syncError && (

                            <p className="mt-4 text-xs text-destructive">

                                The last synchronization reported an error.
                                Retry synchronization or inspect backend
                                logs securely.

                            </p>

                        )}

                    </CardContent>

                </Card>

                {/* PROTECTION */}

                <Card>

                    <CardHeader>

                        <CardTitle>
                            Backup & Protection
                        </CardTitle>

                    </CardHeader>

                    <CardContent>

                        <dl className="grid gap-5 sm:grid-cols-2">

                            <AtlasDetailField label="Cloud Backup">

                                {formatAtlasBoolean(
                                    cluster.backupEnabled,
                                )}

                            </AtlasDetailField>

                            <AtlasDetailField label="Point-in-time Recovery">

                                {formatAtlasBoolean(
                                    cluster.pitEnabled,
                                )}

                            </AtlasDetailField>

                            <AtlasDetailField label="Termination Protection">

                                {formatAtlasBoolean(
                                    cluster.terminationProtectionEnabled,
                                )}

                            </AtlasDetailField>

                        </dl>

                    </CardContent>

                </Card>

            </div>

        </div>
    );
}
