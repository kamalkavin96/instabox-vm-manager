import {
    KeyRound,
    Plus,
    RefreshCw,
    Loader2,
    AlertCircle,
} from "lucide-react";

import {
    Button,
} from "@/components/ui/button";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import {
    Alert,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert";

import AtlasBreadcrumb
    from "../../common/components/AtlasBreadcrumb";

import AtlasSyncButton
    from "../../common/components/AtlasSyncButton";

import AtlasErrorState
    from "../../common/components/AtlasErrorState";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

import AtlasAccountsStats
    from "../components/AtlasAccountsStats";

import AtlasAccountsToolbar
    from "../components/AtlasAccountsToolbar";

import AtlasAccountsTable
    from "../components/AtlasAccountsTable";

import AddAtlasAccountDialog
    from "../components/AddAtlasAccountDialog";

import DeleteAtlasAccountDialog
    from "../components/DeleteAtlasAccountDialog";

import {
    useAtlasAccountsPage,
} from "../hooks/useAtlasAccountsPage";


// ==================================================
// ACCOUNTS PAGE
// ==================================================

export default function AtlasAccountsPage() {

    const {

        // Account data

        accountsData,

        summary,


        // Query states

        isAccountsLoading,

        isAccountsFetching,

        isAccountsError,

        accountsError,

        isSummaryLoading,

        isSummaryFetching,

        isSummaryError,

        summaryError,

        isRefreshing,

        isSearching,


        // Pagination

        page,

        pageSize,

        handlePageChange,

        handlePageSizeChange,


        // Search and filters

        search,

        setSearch,

        authType,

        status,

        syncStatus,

        enabled,

        hasFilters,

        handleAuthTypeChange,

        handleStatusChange,

        handleSyncStatusChange,

        handleEnabledChange,

        handleResetFilters,


        // Add account

        addDialogOpen,

        setAddDialogOpen,


        // Delete account

        selectedAccount,

        deleteError,

        handleOpenDeleteDialog,

        handleDeleteDialogOpenChange,

        handleDeleteAccount,


        // Operations

        syncingAccountId,

        deletingAccountId,

        isSyncingAll,

        isOperationInProgress,

        handleSyncAccount,

        handleSyncAllAccounts,

        handleRefresh,

        handleViewAccount,


        // Refetch

        refetchAccounts,

        refetchSummary,

    } = useAtlasAccountsPage();


    const hasEnabledAccounts =

        summary?.enabledAccounts != null

            ? summary.enabledAccounts > 0

            : true;


    return (

        <div className="space-y-6">

            {/* ================================== */}
            {/* BREADCRUMB                         */}
            {/* ================================== */}

            <AtlasBreadcrumb

                items={[

                    {
                        label: "Accounts",
                    },

                ]}

            />


            {/* ================================== */}
            {/* PAGE HEADER                        */}
            {/* ================================== */}

            <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

                <div className="flex items-start gap-3">

                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-emerald-500/10">

                        <KeyRound className="size-6 text-emerald-600 dark:text-emerald-400" />

                    </div>

                    <div className="space-y-1">

                        <h1 className="text-2xl font-semibold tracking-tight">

                            MongoDB Atlas Accounts

                        </h1>

                        <p className="text-sm text-muted-foreground">

                            Manage Atlas credentials, organizations,

                            projects and cluster synchronization.

                        </p>

                    </div>

                </div>


                {/* Header Actions */}

                <div className="flex flex-wrap items-center gap-2">

                    {/* Refresh */}

                    <Button

                        variant="outline"

                        disabled={isRefreshing}

                        onClick={() => void handleRefresh()}

                    >

                        {isRefreshing ? (

                            <Loader2 className="mr-2 size-4 animate-spin" />

                        ) : (

                            <RefreshCw className="mr-2 size-4" />

                        )}

                        Refresh

                    </Button>


                    {/* Sync All */}

                    <AtlasSyncButton

                        label="Sync All"

                        loadingLabel="Synchronizing..."

                        isSyncing={isSyncingAll}

                        disabled={

                            isOperationInProgress

                            || !hasEnabledAccounts

                        }

                        onSync={handleSyncAllAccounts}

                    />


                    {/* Add Account */}

                    <Button

                        disabled={isOperationInProgress}

                        onClick={() => setAddDialogOpen(true)}

                    >

                        <Plus className="mr-2 size-4" />

                        Add Account

                    </Button>

                </div>

            </div>


            {/* ================================== */}
            {/* SUMMARY ERROR                      */}
            {/* ================================== */}

            {isSummaryError && (

                <Alert variant="destructive">

                    <AlertCircle className="size-4" />

                    <AlertTitle>

                        Account statistics unavailable

                    </AlertTitle>

                    <AlertDescription>

                        <div className="flex flex-wrap items-center justify-between gap-3">

                            <span>

                                {getAtlasErrorMessage(

                                    summaryError,

                                    "Unable to load account statistics.",

                                )}

                            </span>

                            <Button

                                variant="outline"

                                size="sm"

                                disabled={isSummaryFetching}

                                onClick={() => void refetchSummary()}

                            >

                                <RefreshCw className="mr-2 size-3.5" />

                                Retry

                            </Button>

                        </div>

                    </AlertDescription>

                </Alert>

            )}


            {/* ================================== */}
            {/* STATISTICS                         */}
            {/* ================================== */}

            <AtlasAccountsStats

                summary={

                    isSummaryError

                        ? undefined

                        : summary

                }

                isLoading={isSummaryLoading}

            />


            {/* ================================== */}
            {/* ACCOUNTS WORKSPACE                 */}
            {/* ================================== */}

            <Card>

                <CardContent className="space-y-4 p-4 sm:p-6">

                    {/* Section Header */}

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div>

                            <h2 className="text-lg font-semibold">

                                Atlas Accounts

                            </h2>

                            <p className="text-xs text-muted-foreground">

                                Manage your configured Atlas credential profiles.

                            </p>

                        </div>

                        {(isAccountsFetching || isSearching) && (

                            <div

                                role="status"

                                className="flex items-center gap-2 text-xs text-muted-foreground"

                            >

                                <Loader2 className="size-3.5 animate-spin" />

                                Updating...

                            </div>

                        )}

                    </div>


                    {/* Filters */}

                    <AtlasAccountsToolbar

                        search={search}

                        authType={authType}

                        status={status}

                        syncStatus={syncStatus}

                        enabled={enabled}

                        onSearchChange={setSearch}

                        onAuthTypeChange={handleAuthTypeChange}

                        onStatusChange={handleStatusChange}

                        onSyncStatusChange={handleSyncStatusChange}

                        onEnabledChange={handleEnabledChange}

                        onReset={handleResetFilters}

                    />


                    {/* Error or Table */}

                    {isAccountsError ? (

                        <AtlasErrorState

                            title="Unable to load Atlas accounts"

                            error={accountsError}

                            isRetrying={isAccountsFetching}

                            onRetry={() => void refetchAccounts()}

                        />

                    ) : (

                        <AtlasAccountsTable

                            data={accountsData}

                            page={page}

                            pageSize={pageSize}

                            isLoading={

                                isAccountsLoading

                                || (

                                    isAccountsFetching

                                    && !accountsData

                                )

                            }

                            isFetching={

                                isAccountsFetching

                                || isSearching

                            }

                            isSyncingAll={isSyncingAll}

                            syncingAccountId={syncingAccountId}

                            deletingAccountId={deletingAccountId}

                            hasFilters={hasFilters}

                            onView={handleViewAccount}

                            onSync={handleSyncAccount}

                            onDelete={handleOpenDeleteDialog}

                            onPageChange={handlePageChange}

                            onPageSizeChange={handlePageSizeChange}

                            onAddAccount={() => setAddDialogOpen(true)}

                            onResetFilters={handleResetFilters}

                        />

                    )}

                </CardContent>

            </Card>


            {/* ================================== */}
            {/* ADD ACCOUNT DIALOG                 */}
            {/* ================================== */}

            <AddAtlasAccountDialog

                open={addDialogOpen}

                onOpenChange={setAddDialogOpen}

            />


            {/* ================================== */}
            {/* DELETE ACCOUNT DIALOG              */}
            {/* ================================== */}

            <DeleteAtlasAccountDialog

                open={Boolean(selectedAccount)}

                account={selectedAccount}

                isDeleting={Boolean(deletingAccountId)}

                error={deleteError}

                onOpenChange={handleDeleteDialogOpenChange}

                onConfirm={handleDeleteAccount}

            />

        </div>

    );

}