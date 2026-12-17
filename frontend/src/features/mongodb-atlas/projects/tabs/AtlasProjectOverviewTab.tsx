import {
    Server,
    Database,
    Layers,
    Cloud,
    Building2,
    KeyRound,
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
import AtlasResourceStatusBadge from "../../common/components/AtlasResourceStatusBadge";
import AtlasSyncStatusBadge from "../../common/components/AtlasSyncStatusBadge";
import AtlasAccountStatusBadge from "../../common/components/AtlasAccountStatusBadge";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import {
    formatAtlasDateTime,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasAccountResponse,
} from "../../accounts/types/atlasAccount.types";

import type {
    AtlasOrganizationResponse,
} from "../../organizations/types/atlasOrganization.types";

import type {
    AtlasProjectResponse,
    AtlasProjectSummaryResponse,
} from "../types/atlasProject.types";

interface AtlasProjectOverviewTabProps {
    project: AtlasProjectResponse;
    account?: AtlasAccountResponse | undefined;
    organization?: AtlasOrganizationResponse | undefined;
    summary?: AtlasProjectSummaryResponse | undefined;
    isLoading?: boolean;
}

export default function AtlasProjectOverviewTab({
    project,
    account,
    organization,
    summary,
    isLoading = false,
}: AtlasProjectOverviewTabProps) {

    return (
        <div className="space-y-6">

            {/* STATISTICS */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <AtlasStatsCard
                    title="Total Clusters"
                    value={summary?.totalClusters}
                    icon={Server}
                    tone="info"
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
                    tone="purple"
                    isLoading={isLoading}
                />

                <AtlasStatsCard
                    title="Connections"
                    value={summary?.totalConnections}
                    icon={Database}
                    isLoading={isLoading}
                />

            </div>

            {/* PROJECT INFORMATION */}

            <div className="grid gap-4 lg:grid-cols-2">

                <Card>

                    <CardHeader>

                        <CardTitle>
                            Project Information
                        </CardTitle>

                        <CardDescription>
                            Imported MongoDB Atlas project.
                        </CardDescription>

                    </CardHeader>

                    <CardContent>

                        <dl className="grid gap-5 sm:grid-cols-2">

                            <AtlasDetailField label="Project Name">

                                {project.projectName}

                            </AtlasDetailField>

                            <AtlasDetailField label="Atlas Project ID">

                                <AtlasCopyableId
                                    value={project.projectId}
                                    maxLength={18}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Local Project ID">

                                <AtlasCopyableId
                                    value={project.id}
                                    maxLength={18}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Resource Status">

                                <AtlasResourceStatusBadge
                                    status={project.resourceStatus}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Atlas Created At">

                                {formatAtlasDateTime(
                                    project.atlasCreatedAt,
                                )}

                            </AtlasDetailField>

                            <AtlasDetailField label="Imported At">

                                {formatAtlasDateTime(
                                    project.createdAt,
                                )}

                            </AtlasDetailField>

                            <AtlasDetailField label="Updated At">

                                {formatAtlasDateTime(
                                    project.updatedAt,
                                )}

                            </AtlasDetailField>

                            <AtlasDetailField
                                label="Description"
                                className="sm:col-span-2"
                            >

                                {project.description || "—"}

                            </AtlasDetailField>

                        </dl>

                    </CardContent>

                </Card>

                {/* SYNCHRONIZATION */}

                <Card>

                    <CardHeader>

                        <CardTitle>
                            Synchronization
                        </CardTitle>

                        <CardDescription>
                            Latest project synchronization information.
                        </CardDescription>

                    </CardHeader>

                    <CardContent>

                        <dl className="grid gap-5 sm:grid-cols-2">

                            <AtlasDetailField label="Sync Status">

                                <AtlasSyncStatusBadge
                                    status={project.syncStatus}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Last Synchronized">

                                {formatAtlasDateTime(
                                    project.syncedAt,
                                )}

                            </AtlasDetailField>

                            <AtlasDetailField label="Resource Status">

                                <AtlasResourceStatusBadge
                                    status={project.resourceStatus}
                                />

                            </AtlasDetailField>

                        </dl>

                        {project.syncError && (

                            <p className="mt-5 rounded-md border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">

                                The last synchronization reported an error.
                                Retry synchronization or inspect the backend
                                logs securely.

                            </p>

                        )}

                    </CardContent>

                </Card>

            </div>

            {/* PARENT RESOURCES */}

            <div className="grid gap-4 lg:grid-cols-2">

                <Card>

                    <CardHeader>

                        <CardTitle className="flex items-center gap-2">

                            <KeyRound className="size-4 text-muted-foreground" />

                            Parent Account

                        </CardTitle>

                    </CardHeader>

                    <CardContent>

                        <dl className="grid gap-5 sm:grid-cols-2">

                            <AtlasDetailField label="Account Name">

                                <Link
                                    className="text-primary hover:underline"
                                    to={ATLAS_ROUTES.ACCOUNT_DETAILS(
                                        project.accountId,
                                    )}
                                >

                                    {account?.accountName || "View Account"}

                                </Link>

                            </AtlasDetailField>

                            <AtlasDetailField label="Account Status">

                                {account ? (

                                    <AtlasAccountStatusBadge
                                        status={account.status}
                                        enabled={account.enabled}
                                    />

                                ) : "Unavailable"}

                            </AtlasDetailField>

                            <AtlasDetailField label="Local Account ID">

                                <AtlasCopyableId
                                    value={project.accountId}
                                    maxLength={18}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Synchronization">

                                <AtlasSyncStatusBadge
                                    status={account?.syncStatus ?? null}
                                />

                            </AtlasDetailField>

                        </dl>

                    </CardContent>

                </Card>

                <Card>

                    <CardHeader>

                        <CardTitle className="flex items-center gap-2">

                            <Building2 className="size-4 text-muted-foreground" />

                            Parent Organization

                        </CardTitle>

                    </CardHeader>

                    <CardContent>

                        <dl className="grid gap-5 sm:grid-cols-2">

                            <AtlasDetailField label="Organization Name">

                                <Link
                                    className="text-primary hover:underline"
                                    to={ATLAS_ROUTES.ORGANIZATION_DETAILS(
                                        project.organizationId,
                                    )}
                                >

                                    {organization?.organizationName
                                        || "View Organization"}

                                </Link>

                            </AtlasDetailField>

                            <AtlasDetailField label="Resource Status">

                                <AtlasResourceStatusBadge
                                    status={organization?.resourceStatus ?? null}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Atlas Organization ID">

                                <AtlasCopyableId
                                    value={organization?.organizationId ?? null}
                                    maxLength={18}
                                />

                            </AtlasDetailField>

                            <AtlasDetailField label="Synchronization">

                                <AtlasSyncStatusBadge
                                    status={organization?.syncStatus ?? null}
                                />

                            </AtlasDetailField>

                        </dl>

                    </CardContent>

                </Card>

            </div>

            {/* CLUSTER DISTRIBUTION */}

            <Card>

                <CardHeader>

                    <CardTitle>
                        Cluster Distribution
                    </CardTitle>

                    <CardDescription>
                        Imported clusters grouped by deployment type.
                    </CardDescription>

                </CardHeader>

                <CardContent>

                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                        <AtlasStatsCard
                            title="Free"
                            value={summary?.freeClusters}
                            icon={Layers}
                            tone="success"
                            isLoading={isLoading}
                        />

                        <AtlasStatsCard
                            title="Flex"
                            value={summary?.flexClusters}
                            icon={Cloud}
                            tone="info"
                            isLoading={isLoading}
                        />

                        <AtlasStatsCard
                            title="Dedicated"
                            value={summary?.dedicatedClusters}
                            icon={Server}
                            tone="purple"
                            isLoading={isLoading}
                        />

                        <AtlasStatsCard
                            title="Unknown"
                            value={summary?.unknownClusters}
                            icon={Database}
                            isLoading={isLoading}
                        />

                    </div>

                </CardContent>

            </Card>

        </div>
    );
}
