import {
    UserRound,
    Plus,
    RefreshCw,
    MoreHorizontal,
    Eye,
    Trash2,
    KeyRound,
    ShieldCheck,
    CheckCircle2,
    CircleAlert,
    Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    AppDataTable,
    type AppTableColumn,
} from "@/components/common/AppDataTable";

import {
    AppTablePagination,
} from "@/components/common/AppTablePagination";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type {
    AtlasAccountResponse,
    AtlasAccountPageResponse,
} from "../types/atlasAccount.types";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

import {
    formatAtlasDateTime,
} from "../../common/utils/atlasFormat.utils";


// =============================================================
// TYPES
// =============================================================

interface AtlasAccountsTableProps {

    data?: AtlasAccountPageResponse | undefined;

    page: number;

    pageSize: number;

    isLoading?: boolean;

    isFetching?: boolean;

    isError?: boolean;

    error?: unknown;

    isSyncingAll?: boolean;

    syncingAccountId?: string | null | undefined;

    deletingAccountId?: string | null | undefined;

    hasFilters?: boolean;

    actionsDisabled?: boolean;

    onView: (account: AtlasAccountResponse) => void;

    onSync: (
        account: AtlasAccountResponse,
    ) => void | Promise<void>;

    onDelete: (account: AtlasAccountResponse) => void;

    onPageChange: (page: number) => void;

    onPageSizeChange: (size: number) => void;

    onAddAccount: () => void;

    onResetFilters: () => void;

    onRetry: () => void;

}


// =============================================================
// STATUS BADGE
// =============================================================

type StatusTone =
    | "success"
    | "danger"
    | "warning"
    | "info"
    | "neutral";


const STATUS_STYLES: Record<StatusTone, {
    badge: string;
    dot: string;
}> = {

    success: {
        badge: "bg-green-500/10 text-green-700 dark:text-green-400",
        dot: "bg-green-600 dark:bg-green-400",
    },

    danger: {
        badge: "bg-red-500/10 text-red-700 dark:text-red-400",
        dot: "bg-red-600 dark:bg-red-400",
    },

    warning: {
        badge: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
        dot: "bg-amber-600 dark:bg-amber-400",
    },

    info: {
        badge: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
        dot: "bg-blue-600 dark:bg-blue-400",
    },

    neutral: {
        badge: "bg-muted text-muted-foreground",
        dot: "bg-muted-foreground",
    },

};


function StatusBadge({
    label,
    tone = "neutral",
    spinning = false,
}: {
    label: string;
    tone?: StatusTone;
    spinning?: boolean;
}) {

    const styles = STATUS_STYLES[tone];

    return (

        <span className={`
            inline-flex items-center gap-1.5
            whitespace-nowrap rounded px-2 py-0.5
            text-[11px] font-semibold uppercase
            ${styles.badge}
        `}>

            {spinning ? (

                <Loader2 className="size-3 animate-spin" />

            ) : (

                <span className={`
                    size-1.5 rounded-full
                    ${styles.dot}
                `} />

            )}

            {label}

        </span>

    );

}


// =============================================================
// ACCOUNT STATUS
// =============================================================

function AccountStatus({
    account,
}: {
    account: AtlasAccountResponse;
}) {

    if (!account.enabled) {

        return <StatusBadge label="Disabled" />;

    }

    switch (account.status) {

        case "ACTIVE":

            return (
                <StatusBadge
                    label="Active"
                    tone="success"
                />
            );

        case "INVALID_CREDENTIALS":

            return (
                <StatusBadge
                    label="Invalid Credentials"
                    tone="danger"
                />
            );

        case "ACCESS_DENIED":

            return (
                <StatusBadge
                    label="Access Denied"
                    tone="danger"
                />
            );

        case "ERROR":

            return (
                <StatusBadge
                    label="Error"
                    tone="danger"
                />
            );

        case "PENDING":

            return (
                <StatusBadge
                    label="Pending"
                    tone="warning"
                />
            );

        default:

            return (
                <StatusBadge
                    label={account.status || "Unknown"}
                />
            );

    }

}


// =============================================================
// SYNCHRONIZATION STATUS
// =============================================================

function SyncStatus({
    status,
}: {
    status: AtlasAccountResponse["syncStatus"];
}) {

    switch (status) {

        case "SUCCESS":

            return (
                <StatusBadge
                    label="Synced"
                    tone="success"
                />
            );

        case "PARTIAL_SUCCESS":

            return (
                <StatusBadge
                    label="Partial Success"
                    tone="warning"
                />
            );

        case "SYNCING":

            return (
                <StatusBadge
                    label="Syncing"
                    tone="info"
                    spinning
                />
            );

        case "FAILED":

            return (
                <StatusBadge
                    label="Failed"
                    tone="danger"
                />
            );

        case "PENDING":

            return (
                <StatusBadge
                    label="Pending"
                    tone="warning"
                />
            );

        default:

            return <StatusBadge label="Unknown" />;

    }

}


// =============================================================
// AUTHENTICATION TYPE
// =============================================================

function AuthenticationType({
    account,
}: {
    account: AtlasAccountResponse;
}) {

    const serviceAccount =
        account.authType === "SERVICE_ACCOUNT";

    const Icon =
        serviceAccount ? ShieldCheck : KeyRound;

    return (

        <div className="
            flex items-center gap-1.5
            whitespace-nowrap text-xs
        ">

            <Icon className="
                size-3.5
                text-muted-foreground
            " />

            {serviceAccount
                ? "Service Account"
                : account.authType === "API_KEY"
                    ? "API Key"
                    : "Unknown"}

        </div>

    );

}


// =============================================================
// CREDENTIAL STATUS
// =============================================================

function CredentialsStatus({
    account,
}: {
    account: AtlasAccountResponse;
}) {

    const configured =

        account.authType === "API_KEY"

            ? Boolean(
                account.publicKey
                && account.privateKeyConfigured
            )

            : account.authType === "SERVICE_ACCOUNT"

                ? Boolean(
                    account.clientId
                    && account.clientSecretConfigured
                )

                : false;


    return configured ? (

        <div className="
            flex items-center gap-1.5
            whitespace-nowrap text-xs
            text-green-700 dark:text-green-400
        ">

            <CheckCircle2 className="size-3.5" />

            Configured

        </div>

    ) : (

        <div className="
            flex items-center gap-1.5
            whitespace-nowrap text-xs
            text-muted-foreground
        ">

            <CircleAlert className="size-3.5" />

            Not configured

        </div>

    );

}


// =============================================================
// ACCOUNT ACTIONS
// =============================================================

interface AccountActionsProps {

    account: AtlasAccountResponse;

    disabled: boolean;

    isSyncing: boolean;

    isDeleting: boolean;

    onView: () => void;

    onSync: () => void;

    onDelete: () => void;

}


function AccountActions({
    account,
    disabled,
    isSyncing,
    isDeleting,
    onView,
    onSync,
    onDelete,
}: AccountActionsProps) {

    const busy = isSyncing || isDeleting;

    const remoteSyncing =
        account.syncStatus === "SYNCING";

    return (

        <DropdownMenu>

            <DropdownMenuTrigger asChild>

                <Button

                    variant="ghost"

                    size="icon"

                    className="size-8"

                    aria-label={`Actions for ${account.accountName}`}

                    disabled={busy}

                >

                    {busy ? (

                        <Loader2 className="size-4 animate-spin" />

                    ) : (

                        <MoreHorizontal className="size-4" />

                    )}

                </Button>

            </DropdownMenuTrigger>


            <DropdownMenuContent align="end">

                <DropdownMenuItem onClick={onView}>

                    <Eye className="mr-2 size-4" />

                    View Details

                </DropdownMenuItem>


                <DropdownMenuItem

                    disabled={
                        disabled
                        || !account.enabled
                        || remoteSyncing
                    }

                    onClick={onSync}

                >

                    <RefreshCw className="mr-2 size-4" />

                    Synchronize

                </DropdownMenuItem>


                <DropdownMenuSeparator />


                <DropdownMenuItem

                    className="
                        text-destructive
                        focus:text-destructive
                    "

                    disabled={
                        disabled
                        || remoteSyncing
                    }

                    onClick={onDelete}

                >

                    <Trash2 className="mr-2 size-4" />

                    Remove Locally

                </DropdownMenuItem>

            </DropdownMenuContent>

        </DropdownMenu>

    );

}


// =============================================================
// ACCOUNTS TABLE
// =============================================================

export default function AtlasAccountsTable({
    data,
    page,
    pageSize,
    isLoading = false,
    isFetching = false,
    isError = false,
    error,
    isSyncingAll = false,
    syncingAccountId,
    deletingAccountId,
    hasFilters = false,
    actionsDisabled = false,
    onView,
    onSync,
    onDelete,
    onPageChange,
    onPageSizeChange,
    onAddAccount,
    onResetFilters,
    onRetry,
}: AtlasAccountsTableProps) {

    const accounts = data?.content ?? [];

    const totalItems = data?.totalElements ?? 0;

    const operationInProgress =

        actionsDisabled
        || isSyncingAll
        || Boolean(syncingAccountId)
        || Boolean(deletingAccountId);


    // =========================================================
    // TABLE COLUMNS
    // =========================================================

    const columns: AppTableColumn<AtlasAccountResponse>[] = [

        {
            id: "account",

            header: "Account Name",

            cell: account => (

                <div className="flex items-center gap-2.5">

                    <div className="
                        flex size-8 shrink-0
                        items-center justify-center
                        rounded-md
                        bg-emerald-500/10
                        text-emerald-700
                        dark:text-emerald-400
                    ">

                        <UserRound className="size-4" />

                    </div>

                    <div className="min-w-0">

                        <button

                            type="button"

                            onClick={() => onView(account)}

                            className="
                                text-left text-sm
                                font-medium text-primary
                                hover:underline
                            "

                        >

                            {account.accountName || account.id}

                        </button>

                        <p

                            className="
                                max-w-[240px] truncate
                                text-xs text-muted-foreground
                            "

                            title={account.description ?? ""}

                        >

                            {account.description
                                || "MongoDB Atlas"}

                        </p>

                    </div>

                </div>

            ),
        },


        {
            id: "accountId",

            header: "Account ID",

            cell: account => (

                <span

                    className="font-mono text-xs"

                    title={account.id}

                >

                    {account.id}

                </span>

            ),
        },


        {
            id: "status",

            header: "Status",

            cell: account => (

                <AccountStatus account={account} />

            ),
        },


        {
            id: "authType",

            header: "Auth Type",

            cell: account => (

                <AuthenticationType account={account} />

            ),
        },


        {
            id: "credentials",

            header: "Credentials",

            cell: account => (

                <CredentialsStatus account={account} />

            ),
        },


        {
            id: "syncStatus",

            header: "Sync Status",

            cell: account => (

                <SyncStatus status={account.syncStatus} />

            ),
        },


        {
            id: "lastSynced",

            header: "Last Synced",

            cell: account => (

                <span className="whitespace-nowrap text-xs">

                    {formatAtlasDateTime(account.syncedAt)}

                </span>

            ),
        },


        {
            id: "createdAt",

            header: "Created At",

            cell: account => (

                <span className="whitespace-nowrap text-xs">

                    {formatAtlasDateTime(account.createdAt)}

                </span>

            ),
        },


        {
            id: "updatedAt",

            header: "Updated At",

            cell: account => (

                <span className="whitespace-nowrap text-xs">

                    {formatAtlasDateTime(account.updatedAt)}

                </span>

            ),
        },


        {
            id: "actions",

            header: "Actions",

            cell: account => (

                <AccountActions

                    account={account}

                    disabled={operationInProgress}

                    isSyncing={
                        syncingAccountId === account.id
                    }

                    isDeleting={
                        deletingAccountId === account.id
                    }

                    onView={() => onView(account)}

                    onSync={() => void onSync(account)}

                    onDelete={() => onDelete(account)}

                />

            ),
        },

    ];


    // =========================================================
    // TABLE RENDER
    // =========================================================

    return (

        <div className="space-y-4">


            <AppDataTable

                data={accounts}

                columns={columns}

                getRowId={account => account.id}

                isLoading={isLoading}

                isFetching={isFetching}

                error={

                    isError

                        ? {
                            title: "Unable to load Atlas accounts",
                            message: getAtlasErrorMessage(
                                error,
                                "Unable to load accounts.",
                            ),
                            retryable: true,
                        }

                        : null

                }

                onRetry={onRetry}

                emptyTitle={

                    hasFilters

                        ? "No matching accounts"

                        : "No accounts found"

                }

                emptyDescription={

                    hasFilters

                        ? "Try changing your search or filters."

                        : "Add your first MongoDB Atlas account to get started."

                }

                emptyActions={

                    hasFilters ? (

                        <Button

                            variant="outline"

                            size="sm"

                            onClick={onResetFilters}

                        >

                            Clear Filters

                        </Button>

                    ) : (

                        <Button

                            size="sm"

                            disabled={operationInProgress}

                            onClick={onAddAccount}

                        >

                            <Plus className="size-4" />

                            Add Account

                        </Button>

                    )

                }

            />


            {/* SERVER-SIDE PAGINATION */}

            {!isError && totalItems > 0 && (

                <AppTablePagination

                    page={page + 1}

                    pageSize={pageSize}

                    totalItems={totalItems}

                    onPageChange={nextPage => {

                        onPageChange(nextPage - 1);

                    }}

                    onPageSizeChange={onPageSizeChange}

                />

            )}


        </div>

    );

}
