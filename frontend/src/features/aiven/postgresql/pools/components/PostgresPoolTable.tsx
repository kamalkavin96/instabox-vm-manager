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
    getPostgresPoolModeLabel,
} from "../../utils/aivenPostgres.utils";

import {
    PostgresPoolActions,
} from "./PostgresPoolActions";

import type {
    AivenPostgresPool,
} from "../../types/aivenPostgres.types";

import type {
    AivenNormalizedError,
} from "../../../types/aiven.error.types";


interface PostgresPoolTableProps {

    pools: readonly AivenPostgresPool[];

    credentialId: number | null;

    isLoading?: boolean;

    isFetching?: boolean;

    actionsDisabled?: boolean;

    error?: AivenNormalizedError | null;

    onRefresh: () => void;

    onView: (pool: AivenPostgresPool) => void;

    onEdit: (pool: AivenPostgresPool) => void;

    onDelete: (pool: AivenPostgresPool) => void;
}


export function PostgresPoolTable({
    pools,
    credentialId,
    isLoading = false,
    isFetching = false,
    actionsDisabled = false,
    error = null,
    onRefresh,
    onView,
    onEdit,
    onDelete,
}: PostgresPoolTableProps) {

    const [search, setSearch] =
        useState("");

    const [page, setPage] =
        useState(1);

    const [pageSize, setPageSize] =
        useState(10);


    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const filteredPools = useMemo(() => {

        return pools.filter((pool) =>

            matchesPostgresSearch(

                search,

                pool.poolName,

                pool.databaseName,

                pool.username,

                pool.poolMode,

                pool.poolSize,

                pool.present
                    ? "Present"
                    : "Missing",

            ),

        );

    }, [pools, search]);


    const currentPage = Math.min(

        page,

        Math.max(
            1,
            Math.ceil(filteredPools.length / pageSize),
        ),

    );


    const visiblePools = filteredPools.slice(

        (currentPage - 1) * pageSize,

        currentPage * pageSize,

    );


    const columns:
        AppTableColumn<AivenPostgresPool>[] = [

            {
                id: "name",

                header: "Pool Name",

                cell: (pool) => (

                    <div className="flex items-center gap-2">

                        <button
                            type="button"
                            className="font-medium text-primary hover:underline"
                            onClick={() => onView(pool)}
                        >
                            {pool.poolName}
                        </button>

                        <AppCopyButton
                            value={pool.poolName}
                        />

                    </div>

                ),
            },

            {
                id: "database",

                header: "Database",

                cell: (pool) =>
                    pool.databaseName,
            },

            {
                id: "username",

                header: "Username",

                cell: (pool) =>
                    pool.username ?? "—",
            },

            {
                id: "mode",

                header: "Pool Mode",

                cell: (pool) => (

                    <AppStatusBadge
                        label={
                            getPostgresPoolModeLabel(
                                pool.poolMode,
                            )
                        }
                        tone="info"
                        showIcon={false}
                    />

                ),
            },

            {
                id: "size",

                header: "Pool Size",

                align: "right",

                cell: (pool) =>
                    pool.poolSize ?? "—",
            },

            {
                id: "status",

                header: "Status",

                cell: (pool) => (

                    <AppStatusBadge
                        label={
                            pool.present
                                ? "Present"
                                : "Missing"
                        }
                        tone={
                            pool.present
                                ? "success"
                                : "warning"
                        }
                    />

                ),
            },

            {
                id: "synced",

                header: "Last Synchronized",

                cell: (pool) =>
                    formatAivenDateTime(
                        pool.syncedAt,
                        timeZone,
                    ),
            },

        ];


    return (
        <div className="space-y-3">

            <AppTableToolbar
                search={search}
                searchPlaceholder="Search connection pools..."
                onSearchChange={(value) => {

                    setSearch(value);

                    setPage(1);

                }}
                onRefresh={onRefresh}
                isRefreshing={isFetching}
            />


            <AppDataTable
                data={visiblePools}
                columns={columns}
                getRowId={(pool) => pool.id}
                isLoading={isLoading}
                isFetching={isFetching}
                error={error}
                onRetry={onRefresh}
                emptyTitle="No connection pools found"
                emptyDescription="Create a connection pool or synchronize existing pools from Aiven."
                rowActions={(pool) => (

                    <PostgresPoolActions
                        pool={pool}
                        credentialId={credentialId}
                        disabled={
                            actionsDisabled ||
                            isFetching ||
                            error !== null
                        }
                        onView={onView}
                        onEdit={onEdit}
                        onDelete={onDelete}
                    />

                )}
            />


            <AppTablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={filteredPools.length}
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