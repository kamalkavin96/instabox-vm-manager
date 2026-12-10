import { Link } from "react-router-dom";

import {
    Building2,
    Clock,
} from "lucide-react";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import {
    AppKeyValueTable,
} from "@/components/common/AppKeyValueTable";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import { useAppSelector } from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    formatAivenDateTime,
    formatAivenStatus,
} from "../../utils/aivenFormat.utils";

import type {
    AivenOrganization,
} from "../types/aivenOrganization.types";


interface OrganizationOverviewTabProps {

    organization: AivenOrganization;

}


export function OrganizationOverviewTab({
    organization,
}: OrganizationOverviewTabProps) {

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    return (
        <div className="grid gap-4 xl:grid-cols-2">

            <AppSectionCard
                title="Organization Information"
                icon={Building2}
            >

                <AppKeyValueTable
                    items={[

                        {
                            id: "organizationId",
                            label: "Organization ID",
                            value: organization.organizationId,
                            copyValue: organization.organizationId,
                            monospace: true,
                        },

                        {
                            id: "name",
                            label: "Organization Name",
                            value: organization.organizationName,
                        },

                        {
                            id: "account",
                            label: "Account ID",
                            value: organization.accountId

                                ? (
                                    <Link
                                        to={aivenPaths.accountDetails(
                                            organization.accountId,
                                        )}
                                        className="text-primary hover:underline"
                                    >
                                        {organization.accountId}
                                    </Link>
                                )

                                : "—",
                        },

                        {
                            id: "tier",
                            label: "Tier",
                            value: formatAivenStatus(
                                organization.tier,
                            ),
                        },

                        {
                            id: "governance",
                            label: "Governance User Group",
                            value:
                                organization.defaultGovernanceUserGroupId ??
                                "—",
                            copyValue:
                                organization.defaultGovernanceUserGroupId ??
                                undefined,
                        },

                        {
                            id: "description",
                            label: "Description",
                            value:
                                organization.description ??
                                "—",
                        },

                        {
                            id: "enabled",
                            label: "Status",
                            value: (

                                <AppStatusBadge
                                    label={
                                        organization.enabled
                                            ? "Enabled"
                                            : "Disabled"
                                    }
                                    tone={
                                        organization.enabled
                                            ? "success"
                                            : "neutral"
                                    }
                                />

                            ),
                        },

                    ]}
                />

            </AppSectionCard>


            <AppSectionCard
                title="Activity"
                icon={Clock}
            >

                <AppKeyValueTable
                    items={[

                        {
                            id: "created",
                            label: "Organization Created",
                            value: formatAivenDateTime(
                                organization.organizationCreatedAt,
                                timeZone,
                            ),
                        },

                        {
                            id: "updated",
                            label: "Organization Updated",
                            value: formatAivenDateTime(
                                organization.organizationUpdatedAt,
                                timeZone,
                            ),
                        },

                        {
                            id: "synced",
                            label: "Last Synced",
                            value: formatAivenDateTime(
                                organization.syncedAt,
                                timeZone,
                            ),
                        },

                        {
                            id: "localCreated",
                            label: "Local Record Created",
                            value: formatAivenDateTime(
                                organization.createdAt,
                                timeZone,
                            ),
                        },

                        {
                            id: "localUpdated",
                            label: "Local Record Updated",
                            value: formatAivenDateTime(
                                organization.updatedAt,
                                timeZone,
                            ),
                        },

                    ]}
                />

            </AppSectionCard>

        </div>
    );

}