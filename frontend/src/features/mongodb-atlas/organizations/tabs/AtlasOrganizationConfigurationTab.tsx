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

import type {
    AtlasAccountResponse,
} from "../../accounts/types/atlasAccount.types";

import type {
    AtlasOrganizationResponse,
} from "../types/atlasOrganization.types";

interface AtlasOrganizationConfigurationTabProps {
    organization: AtlasOrganizationResponse;
    account?: AtlasAccountResponse;
}

export default function AtlasOrganizationConfigurationTab({
    organization,
    account,
}: AtlasOrganizationConfigurationTabProps) {

    const consoleUrl =
        "https://cloud.mongodb.com/v2#/org/"
        + encodeURIComponent(organization.organizationId)
        + "/projects";

    return (
        <div className="space-y-6">

            <Alert>

                <Info className="size-4" />

                <AlertDescription>

                    Organization configuration is currently read-only.
                    Remote configuration changes will be supported in Phase C.

                </AlertDescription>

            </Alert>

            <Card>

                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">

                    <div className="space-y-1">

                        <CardTitle>
                            General Configuration
                        </CardTitle>

                        <CardDescription>
                            Organization identity and imported configuration.
                        </CardDescription>

                    </div>

                    <Button variant="outline" asChild>

                        <a
                            href={consoleUrl}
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

                        <AtlasDetailField label="Organization Name">
                            {organization.organizationName}
                        </AtlasDetailField>

                        <AtlasDetailField label="Atlas Organization ID">

                            <AtlasCopyableId
                                value={organization.organizationId}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField label="Local Organization ID">

                            <AtlasCopyableId
                                value={organization.id}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField label="Parent Account ID">

                            <AtlasCopyableId
                                value={organization.accountId}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField
                            label="Description"
                            className="sm:col-span-2"
                        >
                            {organization.description || "—"}
                        </AtlasDetailField>

                    </dl>

                </CardContent>

            </Card>

            <Card>

                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">

                    <div className="space-y-1">

                        <CardTitle>
                            Authentication Configuration
                        </CardTitle>

                        <CardDescription>
                            Authentication inherited from the parent account.
                        </CardDescription>

                    </div>

                    <Button variant="outline" asChild>

                        <Link
                            to={
                                ATLAS_ROUTES.ACCOUNT_DETAILS(
                                    organization.accountId,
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

                        <AtlasDetailField label="Account Name">

                            {account?.accountName || "Unavailable"}

                        </AtlasDetailField>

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

                    </dl>

                </CardContent>

            </Card>

            <AtlasPendingFeature
                title="Organization Settings"
                description="Manage actual MongoDB Atlas organization configuration directly from Cloud Manager."
                icon={Settings}
                features={[
                    "Rename Organization",
                    "Security Settings",
                    "Organization Policies",
                    "API Access Settings",
                ]}
            />

        </div>
    );
}
