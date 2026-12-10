import {
    useMemo,
    useState,
} from "react";

import {
    Users,
    Plus,
    RefreshCw,
} from "lucide-react";

import { Link } from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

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

import { Button } from "@/components/ui/button";

import { useAppSelector } from "@/store/hooks";

import {
    AivenCredentialSelector,
} from "@/features/aiven/components/AivenCredentialSelector";

import {
    useAivenCredential,
} from "../../hooks/useAivenCredential";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import {
    normalizeAivenError,
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useGetAivenAccountsQuery,
    useGetAivenAccountsByCredentialQuery,
    useSyncAivenAccountsMutation,
} from "../services/aivenAccountApi";

import {
    AccountDialog,
} from "../components/AccountDialog";

import {
    AccountActions,
} from "../components/AccountActions";

import type {
    AivenAccount,
} from "../types/aivenAccount.types";


const EMPTY_ACCOUNTS: AivenAccount[] = [];


export default function AccountsPage() {

    const { credentialId } = useAivenCredential();

    return (
        <AccountsWorkspace
            key={credentialId ?? "all"}
            credentialId={credentialId}
        />
    );

}


function AccountsWorkspace({
    credentialId,
}: {
    credentialId: number | null;
}) {

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);

    const [dialogOpen, setDialogOpen] =
        useState(false);

    const [editingAccount, setEditingAccount] =
        useState<AivenAccount>();

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    // All locally synchronized accounts

    const allQuery = useGetAivenAccountsQuery(
        undefined,
        {
            skip: credentialId !== null,
        },
    );


    // Live accounts for the selected credential

    const credentialQuery =
        useGetAivenAccountsByCredentialQuery(
            credentialId ?? skipToken,
        );


    const query =
        credentialId === null
            ? allQuery
            : credentialQuery;


    const accounts =
        query.currentData ?? EMPTY_ACCOUNTS;


    const [
        syncAccounts,
        { isLoading: isSyncing },
    ] = useSyncAivenAccountsMutation();


    const filteredAccounts = useMemo(() => {

        const keyword =
            search.trim().toLowerCase();

        if (!keyword) return accounts;

        return accounts.filter(
            (account: AivenAccount) => [

                account.accountName,

                account.accountId,

                account.organizationId,

                account.description,

            ].some(
                (value) =>
                    value?.toLowerCase().includes(
                        keyword,
                    ),
            ),
        );

    }, [accounts, search]);


    const pageCount = Math.max(
        1,
        Math.ceil(
            filteredAccounts.length / pageSize,
        ),
    );

    const currentPage = Math.min(
        page,
        pageCount,
    );

    const visibleAccounts =
        filteredAccounts.slice(
            (currentPage - 1) * pageSize,
            currentPage * pageSize,
        );


    async function handleSync() {

        if (
            credentialId === null ||
            isSyncing
        ) return;

        try {

            const result =
                await syncAccounts(
                    credentialId,
                ).unwrap();

            toast.success(
                `Synchronized ${result.length} accounts`,
            );

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        }

    }


    function handleCreate() {

        setEditingAccount(undefined);

        setDialogOpen(true);

    }


    function handleEdit(account: AivenAccount) {

        setEditingAccount(account);

        setDialogOpen(true);

    }


    const columns: AppTableColumn<AivenAccount>[] = [

        {
            id: "name",
            header: "Account Name",
            cell: (account) => (

                <Link
                    to={aivenPaths.accountDetails(
                        account.accountId,
                    )}
                    className="font-medium text-primary hover:underline"
                >
                    {account.accountName}
                </Link>

            ),
        },

        {
            id: "accountId",
            header: "Account ID",
            cell: (account) => (

                <span className="font-mono text-xs">
                    {account.accountId}
                </span>

            ),
        },

        {
            id: "organization",
            header: "Organization ID",
            cell: (account) =>
                account.organizationId ?? "—",
        },

        {
            id: "status",
            header: "Status",
            cell: (account) => (

                <AppStatusBadge
                    label={
                        account.enabled
                            ? "Enabled"
                            : "Disabled"
                    }
                    tone={
                        account.enabled
                            ? "success"
                            : "neutral"
                    }
                />

            ),
        },

        {
            id: "created",
            header: "Created At",
            cell: (account) =>
                formatAivenDateTime(
                    account.accountCreatedAt,
                    timeZone,
                ),
        },

        {
            id: "synced",
            header: "Last Synced",
            cell: (account) =>
                formatAivenDateTime(
                    account.syncedAt,
                    timeZone,
                ),
        },

    ];


    return (
        <div className="space-y-4">

            <AppPageHeader
                title="Accounts"
                subtitle="Manage Aiven accounts"
                breadcrumb="Aiven / Accounts"
                icon={<Users className="size-5" />}
                metadata={
                    <span>
                        {accounts.length} accounts
                    </span>
                }
                actions={

                    <>

                        <Button
                            variant="outline"
                            disabled={
                                credentialId === null ||
                                isSyncing
                            }
                            onClick={handleSync}
                        >
                            <RefreshCw
                                className={
                                    isSyncing
                                        ? "size-4 animate-spin"
                                        : "size-4"
                                }
                            />

                            Sync Accounts

                        </Button>

                        <Button
                            disabled={credentialId === null}
                            onClick={handleCreate}
                        >
                            <Plus className="size-4" />

                            Create Account

                        </Button>

                    </>

                }
            />


            <AppTableToolbar
                search={search}
                onSearchChange={(value) => {
                    setSearch(value);
                    setPage(1);
                }}
                searchPlaceholder="Search accounts..."
                filters={<AivenCredentialSelector />}
                onRefresh={() => query.refetch()}
                isRefreshing={query.isFetching}
            />


            {credentialId === null && (

                <div className="rounded-md border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">

                    Showing locally synchronized accounts.
                    Select a credential to manage live accounts.

                </div>

            )}


            <AppDataTable
                data={visibleAccounts}
                columns={columns}
                getRowId={(account) => account.accountId}
                isLoading={query.isLoading}
                isFetching={query.isFetching}
                error={
                    query.isError
                        ? normalizeAivenError(query.error)
                        : null
                }
                onRetry={() => query.refetch()}
                emptyTitle={
                    search.trim()
                        ? "No matching accounts"
                        : "No accounts found"
                }
                rowActions={(account) => (

                    <AccountActions
                        account={account}
                        credentialId={credentialId}
                        onEdit={handleEdit}
                    />

                )}
            />


            {filteredAccounts.length > 0 && (

                <AppTablePagination
                    page={currentPage}
                    pageSize={pageSize}
                    totalItems={filteredAccounts.length}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                />

            )}


            {credentialId !== null && (

                <AccountDialog
                    open={dialogOpen}
                    credentialId={credentialId}
                    account={editingAccount}
                    onClose={() => {
                        setDialogOpen(false);
                        setEditingAccount(undefined);
                    }}
                />

            )}

        </div>
    );

}