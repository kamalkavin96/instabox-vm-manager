import { Link } from "react-router-dom";

import {
    AppDataTable,
    type AppTableColumn,
} from "@/components/common/AppDataTable";

import {
    AppTableToolbar,
} from "@/components/common/AppTableToolbar";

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
} from "../../utils/aivenFormat.utils";

import {
    normalizeAivenError,
} from "../../utils/aivenError.utils";

import {
    useGetAivenOrganizationAccessQuery,
} from "../services/aivenOrganizationApi";

import type {
    AivenOrganizationAccess,
} from "../types/aivenOrganization.types";


interface OrganizationAccessTabProps {

    organizationId: string;

}


export function OrganizationAccessTab({
    organizationId,
}: OrganizationAccessTabProps) {

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const {
        currentData,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenOrganizationAccessQuery(
        organizationId,
    );


    const columns:
        AppTableColumn<AivenOrganizationAccess>[] = [

            {
                id: "credential",
                header: "Credential",
                cell: (access) => (

                    <Link
                        to={aivenPaths.credentialDetails(
                            access.credentialId,
                        )}
                        className="font-medium text-primary hover:underline"
                    >
                        {access.credentialName}
                    </Link>

                ),
            },

            {
                id: "access",
                header: "Access",
                cell: (access) => (

                    <AppStatusBadge
                        label={
                            access.accessible
                                ? "Accessible"
                                : "Unavailable"
                        }
                        tone={
                            access.accessible
                                ? "success"
                                : "error"
                        }
                    />

                ),
            },

            {
                id: "credentialStatus",
                header: "Credential Status",
                cell: (access) => (

                    <AppStatusBadge
                        label={
                            access.credentialEnabled
                                ? "Enabled"
                                : "Disabled"
                        }
                        tone={
                            access.credentialEnabled
                                ? "success"
                                : "neutral"
                        }
                    />

                ),
            },

            {
                id: "expires",
                header: "Credential Expiration",
                cell: (access) =>
                    formatAivenDateTime(
                        access.credentialExpiresAt,
                        timeZone,
                    ),
            },

            {
                id: "lastSeen",
                header: "Last Seen",
                cell: (access) =>
                    formatAivenDateTime(
                        access.lastSeenAt,
                        timeZone,
                    ),
            },

            {
                id: "synced",
                header: "Last Synced",
                cell: (access) =>
                    formatAivenDateTime(
                        access.syncedAt,
                        timeZone,
                    ),
            },

        ];


    return (
        <div className="space-y-4">

            <div>

                <h2 className="font-semibold">
                    Credential Access
                </h2>

                <p className="text-sm text-muted-foreground">
                    Locally synchronized organization access information.
                </p>

            </div>


            <AppTableToolbar
                onRefresh={() => refetch()}
                isRefreshing={isFetching}
            />


            <AppDataTable
                data={currentData ?? []}
                columns={columns}
                getRowId={(access) => access.id}
                isLoading={isLoading}
                isFetching={isFetching}
                error={
                    isError
                        ? normalizeAivenError(error)
                        : null
                }
                onRetry={() => refetch()}
                emptyTitle="No credential access found"
                emptyDescription="Synchronize organizations to update access information."
            />

        </div>
    );

}