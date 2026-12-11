import { useMemo, useState } from "react";

import {
    Users,
    UserRound,
    UserCheck,
    KeyRound,
    Plus,
    RefreshCw,
    CheckCircle2,
    CircleAlert,
    type LucideIcon,
} from "lucide-react";

import { Link } from "react-router-dom";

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

import { Button } from "@/components/ui/button";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    useGetAivenAccountsQuery,
    useSyncAllAivenAccountsMutation,
} from "../services/aivenAccountApi";

import type {
    AivenAccount,
} from "../types/aivenAccount.types";

import {
    AddAccountDialog,
} from "../components/AddAccountDialog";


const EMPTY_ACCOUNTS: AivenAccount[] = [];


// =============================================================
// STAT CARD
// =============================================================

interface AccountStatCardProps {
    title: string;
    value: number;
    icon: LucideIcon;
    iconClassName: string;
    loading?: boolean;
}


function AccountStatCard({
    title,
    value,
    icon: Icon,
    iconClassName,
    loading = false,
}: AccountStatCardProps) {

    return (

        <div className="
            flex items-center gap-3
            rounded-lg border
            bg-card px-4 py-3
        ">

            <div className={`
                flex size-10 shrink-0
                items-center justify-center
                rounded-md
                ${iconClassName}
            `}>

                <Icon className="size-5" />

            </div>

            <div className="min-w-0 space-y-0.5">

                <p className="text-xs font-medium text-muted-foreground">
                    {title}
                </p>

                {loading ? (

                    <div className="
                        h-7 w-12 animate-pulse
                        rounded bg-muted
                    " />

                ) : (

                    <p className="
                        text-2xl font-semibold
                        leading-7 tracking-tight
                        tabular-nums
                    ">
                        {value}
                    </p>

                )}

            </div>

        </div>

    );

}


// =============================================================
// ACCOUNT STATUS
// =============================================================

function isActiveAccount(account: AivenAccount): boolean {

    return account.state?.toLowerCase() === "active";

}


function AccountStatus({
    state,
}: {
    state: string | null;
}) {

    const active = state?.toLowerCase() === "active";

    return (

        <span className={`
            inline-flex items-center gap-1.5
            rounded px-2 py-0.5
            text-[11px] font-semibold uppercase
            ${active
                ? "bg-green-500/10 text-green-700 dark:text-green-400"
                : "bg-muted text-muted-foreground"
            }
        `}>

            <span className={`
                size-1.5 rounded-full
                ${active
                    ? "bg-green-600 dark:bg-green-400"
                    : "bg-muted-foreground"
                }
            `} />

            {state || "Unknown"}

        </span>

    );

}


// =============================================================
// DATE FORMAT
// =============================================================

function formatDateTime(
    value: string | null | undefined,
): string {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
    }).format(date);

}


// =============================================================
// ERROR MESSAGE
// =============================================================

function getErrorMessage(error: unknown): string {

    if (error instanceof Error) {
        return error.message;
    }

    if (typeof error === "object" && error !== null) {

        const response = error as {
            status?: number | string;
            error?: string;
            data?: {
                message?: string;
            };
        };

        if (typeof response.data?.message === "string") {
            return response.data.message;
        }

        if (response.status === "FETCH_ERROR") {
            return "Unable to connect to the backend";
        }

        if (typeof response.error === "string") {
            return response.error;
        }

        if (response.status) {
            return `Request failed (${response.status})`;
        }

    }

    return "Something went wrong. Please try again.";

}


// =============================================================
// ACCOUNTS PAGE
// =============================================================

export default function AccountsPage() {

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);

    const [dialogOpen, setDialogOpen] = useState(false);


    // =========================================================
    // API QUERIES
    // =========================================================

    const {
        currentData,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenAccountsQuery();


    const [
        syncAllAccounts,
        { isLoading: isSyncing },
    ] = useSyncAllAivenAccountsMutation();


    const accounts = currentData ?? EMPTY_ACCOUNTS;


    // =========================================================
    // ACCOUNT STATISTICS
    // =========================================================

    const statistics = useMemo(() => {

        return {

            total: accounts.length,

            active: accounts.filter(
                isActiveAccount,
            ).length,

            configured: accounts.filter(
                (account) => account.tokenConfigured,
            ).length,

        };

    }, [accounts]);


    // =========================================================
    // SEARCH
    // =========================================================

    const filteredAccounts = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        if (!keyword) return accounts;

        return accounts.filter((account) =>

            [
                account.realName,
                account.email,
                account.userId,
                account.state,
                account.country,
                account.tenant,
            ].some((value) =>
                value?.toLowerCase().includes(keyword),
            ),

        );

    }, [accounts, search]);


    // =========================================================
    // PAGINATION
    // =========================================================

    const pageCount = Math.max(
        1,
        Math.ceil(filteredAccounts.length / pageSize),
    );

    const currentPage = Math.min(page, pageCount);

    const visibleAccounts = filteredAccounts.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
    );


    // =========================================================
    // SYNC ALL ACCOUNTS
    // =========================================================

    async function handleSyncAll() {

        if (isSyncing || dialogOpen || !accounts.length) {
            return;
        }

        try {

            const result = await syncAllAccounts().unwrap();

            if (result.status === "SUCCESS") {

                toast.success(
                    "Accounts synchronized successfully",
                    {
                        description:
                            `${result.successfulAccounts} accounts, `
                            + `${result.resources.organizations} organizations, `
                            + `${result.resources.projects} projects and `
                            + `${result.resources.services} services processed.`,
                    },
                );

            } else if (result.status === "PARTIAL_SUCCESS") {

                toast.warning(
                    "Synchronization partially completed",
                    {
                        description:
                            `${result.successfulAccounts} successful, `
                            + `${result.failedAccounts} failed.`,
                    },
                );

            } else {

                toast.error("Account synchronization failed");

            }

        } catch (error) {

            const response = error as {
                data?: {
                    status?: string;
                    failedAccounts?: number;
                };
            };

            if (response?.data?.status === "FAILED") {

                toast.error(
                    "Account synchronization failed",
                    {
                        description:
                            `${response.data.failedAccounts ?? 0} accounts failed.`,
                    },
                );

            } else {

                toast.error(getErrorMessage(error));

            }

        }

    }


    // =========================================================
    // TABLE COLUMNS
    // =========================================================

    const columns: AppTableColumn<AivenAccount>[] = [

        {
            id: "account",

            header: "Account Name",

            cell: (account) => (

                <div className="flex items-center gap-2.5">

                    <div className="
                        flex size-8 shrink-0
                        items-center justify-center
                        rounded-md
                        bg-blue-500/10
                        text-blue-700 dark:text-blue-400
                    ">

                        <UserRound className="size-4" />

                    </div>

                    <div className="min-w-0">

                        <Link
                            to={aivenPaths.accountDetails(
                                account.userId,
                            )}
                            className="
                                text-sm font-medium
                                text-primary
                                hover:underline
                            "
                        >

                            {account.realName
                                || account.email
                                || account.userId}

                        </Link>

                        <p className="text-xs text-muted-foreground">

                            {account.email || "—"}

                        </p>

                    </div>

                </div>

            ),
        },


        {
            id: "userId",

            header: "User ID",

            cell: (account) => (

                <span
                    className="font-mono text-xs"
                    title={account.userId}
                >
                    {account.userId}
                </span>

            ),
        },


        {
            id: "state",

            header: "Status",

            cell: (account) => (

                <AccountStatus state={account.state} />

            ),
        },


        {
            id: "token",

            header: "API Token",

            cell: (account) => (

                account.tokenConfigured ? (

                    <div className="
                        flex items-center gap-1.5
                        text-xs text-green-700
                        dark:text-green-400
                    ">

                        <CheckCircle2 className="size-3.5" />

                        Configured

                    </div>

                ) : (

                    <div className="
                        flex items-center gap-1.5
                        text-xs text-muted-foreground
                    ">

                        <CircleAlert className="size-3.5" />

                        Not configured

                    </div>

                )

            ),
        },


        {
            id: "country",

            header: "Country",

            cell: (account) => account.country || "—",
        },


        {
            id: "createdAt",

            header: "Created At",

            cell: (account) => (

                <span className="whitespace-nowrap text-xs">

                    {formatDateTime(account.createdAt)}

                </span>

            ),
        },


        {
            id: "updatedAt",

            header: "Updated At",

            cell: (account) => (

                <span className="whitespace-nowrap text-xs">

                    {formatDateTime(account.updatedAt)}

                </span>

            ),
        },

    ];


    // =========================================================
    // PAGE RENDER
    // =========================================================

    return (

        <div className="space-y-4">


            {/* ============================================= */}
            {/* PAGE HEADER                                   */}
            {/* ============================================= */}

            <AppPageHeader

                title="Accounts"

                breadcrumb="Aiven / Accounts"

                icon={<Users className="size-5" />}

                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={
                                isSyncing
                                || isLoading
                                || isError
                                || dialogOpen
                                || accounts.length === 0
                            }
                            onClick={handleSyncAll}
                        >

                            <RefreshCw className={`
                                size-4
                                ${isSyncing ? "animate-spin" : ""}
                            `} />

                            {isSyncing ? "Synchronizing..." : "Sync All"}

                        </Button>


                        <Button
                            size="sm"
                            disabled={isSyncing}
                            onClick={() => setDialogOpen(true)}
                        >

                            <Plus className="size-4" />

                            Add Account

                        </Button>

                    </div>

                }

            />


            {/* ============================================= */}
            {/* ACCOUNT STATISTICS                            */}
            {/* ============================================= */}

            {(!isError || currentData !== undefined) && (

                <div className="
                    grid grid-cols-1 gap-3
                    sm:grid-cols-2
                    lg:grid-cols-3
                ">

                    <AccountStatCard

                        title="Total Accounts"

                        value={statistics.total}

                        icon={Users}

                        loading={isLoading}

                        iconClassName="
                            bg-blue-500/10
                            text-blue-700
                            dark:text-blue-400
                        "

                    />


                    <AccountStatCard

                        title="Active Accounts"

                        value={statistics.active}

                        icon={UserCheck}

                        loading={isLoading}

                        iconClassName="
                            bg-green-500/10
                            text-green-700
                            dark:text-green-400
                        "

                    />


                    <AccountStatCard

                        title="Configured Tokens"

                        value={statistics.configured}

                        icon={KeyRound}

                        loading={isLoading}

                        iconClassName="
                            bg-violet-500/10
                            text-violet-700
                            dark:text-violet-400
                        "

                    />

                </div>

            )}


            {/* ============================================= */}
            {/* TABLE TOOLBAR                                 */}
            {/* ============================================= */}

            <AppTableToolbar

                search={search}

                onSearchChange={(value) => {

                    setSearch(value);

                    setPage(1);

                }}

                searchPlaceholder="Search accounts..."

                onRefresh={() => refetch()}

                isRefreshing={isFetching}

            />


            {/* ============================================= */}
            {/* ACCOUNTS TABLE                                */}
            {/* ============================================= */}

            <AppDataTable

                data={visibleAccounts}

                columns={columns}

                getRowId={(account) => account.id}

                isLoading={isLoading}

                isFetching={isFetching}

                error={
                    isError
                        ? {
                            title: "Unable to load accounts",
                            message: getErrorMessage(error),
                            retryable: true,
                        }
                        : null
                }

                onRetry={() => refetch()}

                emptyTitle={
                    search.trim()
                        ? "No matching accounts"
                        : "No accounts found"
                }

                emptyDescription={
                    search.trim()
                        ? "Try changing your search."
                        : "Add your first Aiven account to get started."
                }

                emptyActions={

                    search.trim() ? (

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {

                                setSearch("");

                                setPage(1);

                            }}
                        >
                            Clear Search
                        </Button>

                    ) : (

                        <Button
                            size="sm"
                            disabled={isSyncing}
                            onClick={() => setDialogOpen(true)}
                        >

                            <Plus className="size-4" />

                            Add Account

                        </Button>

                    )

                }

            />


            {/* ============================================= */}
            {/* PAGINATION                                    */}
            {/* ============================================= */}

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


            {/* ============================================= */}
            {/* ADD ACCOUNT DIALOG                            */}
            {/* ============================================= */}

            <AddAccountDialog

                open={dialogOpen}

                onClose={() => setDialogOpen(false)}

            />


        </div>

    );

}