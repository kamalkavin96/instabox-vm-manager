import { Link } from "react-router-dom";

import {
    ExternalLink,
    Settings,
    Info,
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

import AtlasDetailField from "../../common/components/AtlasDetailField";
import AtlasCopyableId from "../../common/components/AtlasCopyableId";
import AtlasPendingFeature from "../../common/components/AtlasPendingFeature";
import AtlasAuthTypeBadge from "../../common/components/AtlasAuthTypeBadge";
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
} from "../types/atlasProject.types";

interface AtlasProjectConfigurationTabProps {
    project: AtlasProjectResponse;
    account?: AtlasAccountResponse | undefined;
    organization?: AtlasOrganizationResponse | undefined;
}

export default function AtlasProjectConfigurationTab({
    project,
    account,
    organization,
}: AtlasProjectConfigurationTabProps) {

    return (
        <div className="space-y-6">

            <Alert>

                <Info className="size-4" />

                <AlertDescription>

                    Project configuration is currently read-only.
                    Remote configuration changes will be available
                    in Phase C.

                </AlertDescription>

            </Alert>

            {/* GENERAL CONFIGURATION */}

            <Card>

                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">

                    <div className="space-y-1">

                        <CardTitle>
                            General Configuration
                        </CardTitle>

                        <CardDescription>
                            Project identity and imported configuration.
                        </CardDescription>

                    </div>

                    <Button variant="outline" asChild>

                        <a
                            href="https://cloud.mongodb.com"
                            target="_blank"
                            rel="noopener noreferrer"
                        >

                            <ExternalLink className="mr-2 size-4" />

                            Atlas Console

                        </a>

                    </Button>

                </CardHeader>

                <CardContent>

                    <dl className="grid gap-5 sm:grid-cols-2">

                        <AtlasDetailField label="Project Name">

                            {project.projectName}

                        </AtlasDetailField>

                        <AtlasDetailField label="Atlas Project ID">

                            <AtlasCopyableId
                                value={project.projectId}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField label="Local Project ID">

                            <AtlasCopyableId
                                value={project.id}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField label="Atlas Created At">

                            {formatAtlasDateTime(
                                project.atlasCreatedAt,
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

            {/* RESOURCE HIERARCHY */}

            <Card>

                <CardHeader>

                    <CardTitle>
                        Resource Hierarchy
                    </CardTitle>

                    <CardDescription>
                        Account and organization owning this project.
                    </CardDescription>

                </CardHeader>

                <CardContent>

                    <dl className="grid gap-5 sm:grid-cols-2">

                        <AtlasDetailField label="Parent Account">

                            <Link
                                className="text-primary hover:underline"
                                to={ATLAS_ROUTES.ACCOUNT_DETAILS(
                                    project.accountId,
                                )}
                            >

                                {account?.accountName || "View Account"}

                            </Link>

                        </AtlasDetailField>

                        <AtlasDetailField label="Local Account ID">

                            <AtlasCopyableId
                                value={project.accountId}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField label="Parent Organization">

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

                        <AtlasDetailField label="Local Organization ID">

                            <AtlasCopyableId
                                value={project.organizationId}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField label="Atlas Organization ID">

                            <AtlasCopyableId
                                value={organization?.organizationId ?? null}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                    </dl>

                </CardContent>

            </Card>

            {/* AUTHENTICATION */}

            <Card>

                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">

                    <div className="space-y-1">

                        <CardTitle>
                            Authentication Configuration
                        </CardTitle>

                        <CardDescription>
                            Administration API credentials are inherited
                            from the parent account.
                        </CardDescription>

                    </div>

                    <Button variant="outline" asChild>

                        <Link
                            to={
                                ATLAS_ROUTES.ACCOUNT_DETAILS(
                                    project.accountId,
                                ) + "?tab=configuration"
                            }
                        >

                            <Settings className="mr-2 size-4" />

                            Configure Account

                        </Link>

                    </Button>

                </CardHeader>

                <CardContent>

                    <dl className="grid gap-5 sm:grid-cols-2">

                        <AtlasDetailField label="Authentication Type">

                            {account ? (

                                <AtlasAuthTypeBadge
                                    authType={account.authType}
                                />

                            ) : "Unavailable"}

                        </AtlasDetailField>

                        <AtlasDetailField label="Account Status">

                            {account ? (

                                <AtlasAccountStatusBadge
                                    status={account.status}
                                    enabled={account.enabled}
                                />

                            ) : "Unavailable"}

                        </AtlasDetailField>

                        <AtlasDetailField label="Credential Source">

                            Parent Account

                        </AtlasDetailField>

                        <AtlasDetailField label="Credential Scope">

                            Atlas Administration API

                        </AtlasDetailField>

                    </dl>

                </CardContent>

            </Card>

            <AtlasPendingFeature
                title="Remote Project Settings"
                description="Manage actual MongoDB Atlas project settings directly from Cloud Manager."
                icon={Settings}
                features={[
                    "Rename Project",
                    "Security Settings",
                    "Project Policies",
                    "Project Configuration",
                ]}
            />

        </div>
    );
}
