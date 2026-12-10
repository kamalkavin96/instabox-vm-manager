import {
    AppDataTable,
    type AppTableColumn,
} from "@/components/common/AppDataTable";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import { useAppSelector } from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import {
    normalizeAivenError,
} from "../../utils/aivenError.utils";

import {
    useGetAivenAccountAccessQuery,
} from "../services/aivenAccountApi";

import type {
    AivenAccountAccess,
} from "../types/aivenAccount.types";


interface AccountAccessTableProps {

    accountId: string;

}


function formatBoolean(
    value: boolean | null,
): string {

    if (value === null) return "Unknown";

    return value ? "Yes" : "No";

}


export function AccountAccessTable({
    accountId,
}: AccountAccessTableProps) {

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
    } = useGetAivenAccountAccessQuery(
        accountId,
    );


    const columns:
        AppTableColumn<AivenAccountAccess>[] = [

            {
                id: "credential",
                header: "Credential",
                cell: (row) => row.credentialName,
            },

            {
                id: "access",
                header: "Access",
                cell: (row) => (

                    <AppStatusBadge
                        label={
                            row.accessible
                                ? "Accessible"
                                : "Unavailable"
                        }
                        tone={
                            row.accessible
                                ? "success"
                                : "error"
                        }
                    />

                ),
            },

            {
                id: "enabled",
                header: "Credential Enabled",
                cell: (row) =>
                    formatBoolean(
                        row.credentialEnabled,
                    ),
            },

            {
                id: "member",
                header: "Member",
                cell: (row) =>
                    formatBoolean(
                        row.accountMember,
                    ),
            },

            {
                id: "owner",
                header: "Owner",
                cell: (row) =>
                    formatBoolean(
                        row.accountOwner,
                    ),
            },

            {
                id: "source",
                header: "Access Source",
                cell: (row) =>
                    row.accessSource ?? "—",
            },

            {
                id: "lastSeen",
                header: "Last Seen",
                cell: (row) =>
                    formatAivenDateTime(
                        row.lastSeenAt,
                        timeZone,
                    ),
            },

            {
                id: "synced",
                header: "Last Synced",
                cell: (row) =>
                    formatAivenDateTime(
                        row.syncedAt,
                        timeZone,
                    ),
            },

        ];


    return (
        <AppDataTable
            data={currentData ?? []}
            columns={columns}
            getRowId={(row) => row.id}
            isLoading={isLoading}
            isFetching={isFetching}
            error={
                isError
                    ? normalizeAivenError(error)
                    : null
            }
            onRetry={() => refetch()}
            emptyTitle="No credential access found"
            emptyDescription="Synchronize accounts to update credential access information."
        />
    );

}