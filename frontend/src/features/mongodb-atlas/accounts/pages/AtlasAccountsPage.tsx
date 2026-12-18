import {
    Users,
    Plus,
    RefreshCw,
    AlertCircle,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";

import {
    Alert,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert";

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


// =============================================================
// ACCOUNTS PAGE
// =============================================================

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


    // =========================================================
    // PAGE STATES
    // =========================================================

    const hasEnabledAccounts =

        summary?.enabledAccounts != null

            ? summary.enabledAccounts > 0

            : true;


    const actionsDisabled =

        isOperationInProgress
        || addDialogOpen
        || Boolean(selectedAccount);


    const isSyncDisabled =

        actionsDisabled
        || isAccountsLoading
        || isAccountsError
        || !hasEnabledAccounts;


    const isAddDisabled =

        isOperationInProgress
        || Boolean(selectedAccount);


    const isTableLoading =

        isAccountsLoading
        || (
            isAccountsFetching
            && !accountsData
        );


    const isTableFetching =

        isAccountsFetching
        || isSearching;


    // =========================================================
    // PAGE ACTIONS
    // =========================================================

    function handleAddAccount() {

        if (!isAddDisabled) {

            setAddDialogOpen(true);

        }

    }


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

                breadcrumb="MongoDB Atlas / Accounts"

                icon={<Users className="size-5" />}

                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <Button

                            variant="outline"

                            size="sm"

                            disabled={isSyncDisabled}

                            onClick={() => {

                                if (!isSyncDisabled) {

                                    void handleSyncAllAccounts();

                                }

                            }}

                        >

                            <RefreshCw className={`
                                size-4
                                ${isSyncingAll ? "animate-spin" : ""}
                            `} />

                            {isSyncingAll
                                ? "Synchronizing..."
                                : "Sync All"}

                        </Button>


                        <Button

                            size="sm"

                            disabled={isAddDisabled}

                            onClick={handleAddAccount}

                        >

                            <Plus className="size-4" />

                            Add Account

                        </Button>

                    </div>

                }

            />


            {/* ============================================= */}
            {/* ACCOUNT STATISTICS ERROR                      */}
            {/* ============================================= */}

            {isSummaryError && (

                <Alert variant="destructive">

                    <AlertCircle className="size-4" />

                    <AlertTitle>

                        Account statistics unavailable

                    </AlertTitle>

                    <AlertDescription>

                        <div className="
                            flex flex-wrap items-center
                            justify-between gap-3
                        ">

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

                                <RefreshCw className={`
                                    size-3.5
                                    ${isSummaryFetching
                                        ? "animate-spin"
                                        : ""}
                                `} />

                                Retry

                            </Button>

                        </div>

                    </AlertDescription>

                </Alert>

            )}


            {/* ============================================= */}
            {/* ACCOUNT STATISTICS                            */}
            {/* ============================================= */}

            {!isSummaryError && (

                <AtlasAccountsStats

                    summary={summary}

                    isLoading={isSummaryLoading}

                />

            )}


            {/* ============================================= */}
            {/* TABLE TOOLBAR                                 */}
            {/* ============================================= */}

            <AtlasAccountsToolbar

                search={search}

                authType={authType}

                status={status}

                syncStatus={syncStatus}

                enabled={enabled}

                hasFilters={hasFilters}

                isRefreshing={
                    isRefreshing
                    || isAccountsFetching
                    || isSummaryFetching
                }

                onSearchChange={setSearch}

                onAuthTypeChange={handleAuthTypeChange}

                onStatusChange={handleStatusChange}

                onSyncStatusChange={handleSyncStatusChange}

                onEnabledChange={handleEnabledChange}

                onRefresh={() => void handleRefresh()}

                onReset={handleResetFilters}

            />


            {/* ============================================= */}
            {/* ACCOUNTS TABLE                                */}
            {/* ============================================= */}

            <AtlasAccountsTable

                data={accountsData}

                page={page}

                pageSize={pageSize}

                isLoading={isTableLoading}

                isFetching={isTableFetching}

                isError={isAccountsError}

                error={accountsError}

                isSyncingAll={isSyncingAll}

                syncingAccountId={syncingAccountId}

                deletingAccountId={deletingAccountId}

                hasFilters={hasFilters}

                actionsDisabled={actionsDisabled}

                onView={handleViewAccount}

                onSync={handleSyncAccount}

                onDelete={handleOpenDeleteDialog}

                onPageChange={handlePageChange}

                onPageSizeChange={handlePageSizeChange}

                onAddAccount={handleAddAccount}

                onResetFilters={handleResetFilters}

                onRetry={() => void refetchAccounts()}

            />


            {/* ============================================= */}
            {/* ADD ACCOUNT DIALOG                            */}
            {/* ============================================= */}

            <AddAtlasAccountDialog

                open={addDialogOpen}

                onOpenChange={setAddDialogOpen}

            />


            {/* ============================================= */}
            {/* DELETE ACCOUNT DIALOG                         */}
            {/* ============================================= */}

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
