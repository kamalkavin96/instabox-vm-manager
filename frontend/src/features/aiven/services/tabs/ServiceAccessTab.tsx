import {
    useMemo,
    useState,
} from "react";

import { Link } from "react-router-dom";

import {
    AppDataTable,
    type AppTableColumn,
} from "@/components/common/AppDataTable";

import {
    AppTableToolbar,
} from "@/components/common/AppTableToolbar";

import {
    AppTablePagination,
} from "@/components/common/AppTablePagination";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import {
    useGetAivenServiceAccessQuery,
} from "../services/aivenServiceApi";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    normalizeAivenError,
} from "../../utils/aivenError.utils";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import {
    useAppSelector,
} from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import type {
    AivenServiceAccess,
} from "../types/aivenService.types";


interface ServiceAccessTabProps {
    serviceId: number;
}


const EMPTY_ACCESS: AivenServiceAccess[] = [];


export function ServiceAccessTab({
    serviceId,
}: ServiceAccessTabProps) {

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);


    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const query =
        useGetAivenServiceAccessQuery(serviceId);


    const records =
        query.currentData ?? EMPTY_ACCESS;


    const filteredRecords = useMemo(() => {

        const value = search.trim().toLowerCase();

        if (!value) return records;

        return records.filter((record) =>

            record.credentialName
                .toLowerCase()
                .includes(value) ||

            String(record.credentialId)
                .includes(value),

        );

    }, [records, search]);


    const currentPage = Math.min(
        page,
        Math.max(
            1,
            Math.ceil(filteredRecords.length / pageSize),
        ),
    );


    const visibleRecords = filteredRecords.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
    );


    const columns:
        AppTableColumn<AivenServiceAccess>[] = [

            {
                id: "credential",
                header: "Credential",
                cell: (record) => (

                    <Link
                        to={aivenPaths.credentialDetails(
                            record.credentialId,
                        )}
                        className="font-medium text-primary hover:underline"
                    >

                        {record.credentialName}

                    </Link>

                ),
            },

            {
                id: "access",
                header: "Recorded Access",
                cell: (record) => (

                    <AppStatusBadge
                        label={
                            record.accessible
                                ? "Accessible"
                                : "Unavailable"
                        }
                        tone={
                            record.accessible
                                ? "success"
                                : "error"
                        }
                    />

                ),
            },

            {
                id: "enabled",
                header: "Credential Status",
                cell: (record) => (

                    <AppStatusBadge
                        label={
                            record.credentialEnabled
                                ? "Enabled"
                                : "Disabled"
                        }
                        tone={
                            record.credentialEnabled
                                ? "success"
                                : "neutral"
                        }
                    />

                ),
            },

            {
                id: "expires",
                header: "Expires At",
                cell: (record) =>
                    formatAivenDateTime(
                        record.credentialExpiresAt,
                        timeZone,
                    ),
            },

            {
                id: "last-seen",
                header: "Last Seen",
                cell: (record) =>
                    formatAivenDateTime(
                        record.lastSeenAt,
                        timeZone,
                    ),
            },

            {
                id: "synced",
                header: "Last Synchronized",
                cell: (record) =>
                    formatAivenDateTime(
                        record.syncedAt,
                        timeZone,
                    ),
            },

        ];


    return (
        <div className="space-y-3">

            <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">

                Credential access is based on previously recorded
                synchronization results. It does not guarantee
                current provider authorization.

            </div>


            <AppTableToolbar
                search={search}
                searchPlaceholder="Search credentials..."
                onSearchChange={(value) => {

                    setSearch(value);

                    setPage(1);

                }}
                onRefresh={() => query.refetch()}
                isRefreshing={query.isFetching}
            />


            <AppDataTable
                data={visibleRecords}
                columns={columns}
                getRowId={(record) => record.id}
                isLoading={query.isLoading}
                isFetching={query.isFetching}
                error={
                    query.isError
                        ? normalizeAivenError(query.error)
                        : null
                }
                onRetry={() => query.refetch()}
                emptyTitle="No credential access records"
                emptyDescription="No matching credential access records are available."
            />


            <AppTablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={filteredRecords.length}
                onPageChange={setPage}
                onPageSizeChange={(value) => {

                    setPageSize(value);

                    setPage(1);

                }}
            />

        </div>
    );
}