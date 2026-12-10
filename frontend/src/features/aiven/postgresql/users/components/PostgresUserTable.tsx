import {
    useMemo,
    useState,
} from "react";

import { ShieldCheck } from "lucide-react";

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
    isProtectedPostgresUser,
    getPostgresReplicationLabel,
} from "../../utils/aivenPostgres.utils";

import {
    PostgresUserActions,
} from "./PostgresUserActions";

import type {
    AivenPostgresUser,
} from "../../types/aivenPostgres.types";

import type {
    AivenNormalizedError,
} from "../../../types/aiven.error.types";


interface PostgresUserTableProps {

    users: readonly AivenPostgresUser[];

    credentialId: number | null;

    isLoading?: boolean;

    isFetching?: boolean;

    actionsDisabled?: boolean;

    error?: AivenNormalizedError | null;

    onRefresh: () => void;

    onResetPassword: (
        user: AivenPostgresUser,
    ) => void;

    onDelete: (
        user: AivenPostgresUser,
    ) => void;
}


export function PostgresUserTable({
    users,
    credentialId,
    isLoading = false,
    isFetching = false,
    actionsDisabled = false,
    error = null,
    onRefresh,
    onResetPassword,
    onDelete,
}: PostgresUserTableProps) {

    const [search, setSearch] =
        useState("");

    const [page, setPage] =
        useState(1);

    const [pageSize, setPageSize] =
        useState(10);


    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const filteredUsers = useMemo(() => {

        return users.filter((user) =>

            matchesPostgresSearch(

                search,

                user.username,

                user.userType,

                user.passwordEncryptionType,

                getPostgresReplicationLabel(
                    user.replicationAllowed,
                ),

                user.present
                    ? "Present"
                    : "Missing",

            ),

        );

    }, [users, search]);


    const currentPage = Math.min(

        page,

        Math.max(
            1,
            Math.ceil(filteredUsers.length / pageSize),
        ),

    );


    const visibleUsers = filteredUsers.slice(

        (currentPage - 1) * pageSize,

        currentPage * pageSize,

    );


    const columns:
        AppTableColumn<AivenPostgresUser>[] = [

            {
                id: "username",

                header: "Username",

                cell: (user) => (

                    <div className="flex items-center gap-2">

                        {isProtectedPostgresUser(user.username) && (

                            <span title="Protected user">

                                <ShieldCheck className="size-4 text-amber-600" />

                            </span>

                        )}

                        <span className="font-medium">
                            {user.username}
                        </span>

                        <AppCopyButton value={user.username} />

                    </div>

                ),
            },

            {
                id: "type",

                header: "User Type",

                cell: (user) =>
                    user.userType ?? "—",
            },

            {
                id: "status",

                header: "Status",

                cell: (user) => (

                    <AppStatusBadge
                        label={
                            user.present
                                ? "Present"
                                : "Missing"
                        }
                        tone={
                            user.present
                                ? "success"
                                : "warning"
                        }
                    />

                ),
            },

            {
                id: "replication",

                header: "Replication",

                cell: (user) => (

                    <AppStatusBadge
                        label={
                            getPostgresReplicationLabel(
                                user.replicationAllowed,
                            )
                        }
                        tone={
                            user.replicationAllowed === true
                                ? "info"
                                : "neutral"
                        }
                    />

                ),
            },

            {
                id: "encryption",

                header: "Encryption",

                cell: (user) =>
                    user.passwordEncryptionType ?? "—",
            },

            {
                id: "password-updated",

                header: "Password Updated",

                cell: (user) =>
                    formatAivenDateTime(
                        user.passwordUpdatedAt,
                        timeZone,
                    ),
            },

            {
                id: "synced",

                header: "Last Synchronized",

                cell: (user) =>
                    formatAivenDateTime(
                        user.syncedAt,
                        timeZone,
                    ),
            },

        ];


    return (
        <div className="space-y-3">

            <AppTableToolbar
                search={search}
                searchPlaceholder="Search PostgreSQL users..."
                onSearchChange={(value) => {

                    setSearch(value);

                    setPage(1);

                }}
                onRefresh={onRefresh}
                isRefreshing={isFetching}
            />


            <AppDataTable
                data={visibleUsers}
                columns={columns}
                getRowId={(user) => user.id}
                isLoading={isLoading}
                isFetching={isFetching}
                error={error}
                onRetry={onRefresh}
                emptyTitle="No PostgreSQL users found"
                emptyDescription="Synchronize users from Aiven or create a new user."
                rowActions={(user) => (

                    <PostgresUserActions
                        user={user}
                        credentialId={credentialId}
                        disabled={
                            actionsDisabled ||
                            isFetching ||
                            error !== null
                        }
                        onResetPassword={onResetPassword}
                        onDelete={onDelete}
                    />

                )}
            />


            <AppTablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={filteredUsers.length}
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