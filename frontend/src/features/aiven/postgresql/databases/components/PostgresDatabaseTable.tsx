import {
    useMemo,
    useState,
} from "react";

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

import AppCopyButton from "@/components/common/AppCopyButton";

import { useAppSelector } from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../../utils/aivenFormat.utils";

import {
    matchesPostgresSearch,
} from "../../utils/aivenPostgres.utils";

import {
    PostgresDatabaseActions,
} from "./PostgresDatabaseActions";

import type {
    AivenNormalizedError,
} from "../../../types/aiven.error.types";

import type {
    AivenPostgresDatabase,
} from "../../types/aivenPostgres.types";


interface PostgresDatabaseTableProps {

    databases: readonly AivenPostgresDatabase[];

    credentialId: number | null;

    isLoading?: boolean;

    isFetching?: boolean;

    actionsDisabled?: boolean;

    error?: AivenNormalizedError | null;

    onRefresh: () => void;

    onDelete: (
        database: AivenPostgresDatabase,
    ) => void;
}


export function PostgresDatabaseTable({
    databases,
    credentialId,
    isLoading = false,
    isFetching = false,
    actionsDisabled = false,
    error = null,
    onRefresh,
    onDelete,
}: PostgresDatabaseTableProps) {

    const [search, setSearch] =
        useState("");

    const [page, setPage] =
        useState(1);

    const [pageSize, setPageSize] =
        useState(10);


    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const filteredDatabases = useMemo(() => {

        return databases.filter((database) =>

            matchesPostgresSearch(

                search,

                database.databaseName,

                database.present
                    ? "Present"
                    : "Missing",

            ),

        );

    }, [databases, search]);


    const totalPages = Math.max(

        1,

        Math.ceil(
            filteredDatabases.length / pageSize,
        ),

    );


    const currentPage =
        Math.min(page, totalPages);


    const visibleDatabases =
        filteredDatabases.slice(

            (currentPage - 1) * pageSize,

            currentPage * pageSize,

        );


    const columns:
        AppTableColumn<AivenPostgresDatabase>[] = [

            {
                id: "name",

                header: "Database Name",

                cell: (database) => (

                    <div className="flex items-center gap-2">

                        <span className="font-medium">
                            {database.databaseName}
                        </span>

                        <AppCopyButton
                            value={database.databaseName}
                        />

                    </div>

                ),
            },

            {
                id: "status",

                header: "Status",

                cell: (database) => (

                    <AppStatusBadge
                        label={
                            database.present
                                ? "Present"
                                : "Missing"
                        }
                        tone={
                            database.present
                                ? "success"
                                : "warning"
                        }
                    />

                ),
            },

            {
                id: "last-seen",

                header: "Last Seen",

                cell: (database) =>
                    formatAivenDateTime(
                        database.lastSeenAt,
                        timeZone,
                    ),
            },

            {
                id: "synced",

                header: "Last Synchronized",

                cell: (database) =>
                    formatAivenDateTime(
                        database.syncedAt,
                        timeZone,
                    ),
            },

            {
                id: "created",

                header: "Record Created",

                cell: (database) =>
                    formatAivenDateTime(
                        database.createdAt,
                        timeZone,
                    ),
            },

            {
                id: "updated",

                header: "Record Updated",

                cell: (database) =>
                    formatAivenDateTime(
                        database.updatedAt,
                        timeZone,
                    ),
            },

        ];


    return (
        <div className="space-y-3">

            <AppTableToolbar
                search={search}
                searchPlaceholder="Search databases..."
                onSearchChange={(value) => {

                    setSearch(value);

                    setPage(1);

                }}
                onRefresh={onRefresh}
                isRefreshing={isFetching}
            />


            <AppDataTable
                data={visibleDatabases}
                columns={columns}
                getRowId={(database) => database.id}
                isLoading={isLoading}
                isFetching={isFetching}
                error={error}
                onRetry={onRefresh}
                emptyTitle="No databases found"
                emptyDescription="Create a database or synchronize existing databases from Aiven."
                rowActions={(database) => (

                    <PostgresDatabaseActions
                        database={database}
                        credentialId={credentialId}
                        disabled={
                            actionsDisabled ||
                            isFetching ||
                            error !== null
                        }
                        onDelete={onDelete}
                    />

                )}
            />


            <AppTablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={filteredDatabases.length}
                pageSizeOptions={[10, 20, 50, 100]}
                onPageChange={setPage}
                onPageSizeChange={(value) => {

                    setPageSize(value);

                    setPage(1);

                }}
            />

        </div>
    );
}