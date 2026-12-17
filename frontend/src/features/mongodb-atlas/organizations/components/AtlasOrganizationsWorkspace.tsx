import {
    Building2,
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
    AlertTitle,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasSyncButton
    from "../../common/components/AtlasSyncButton";

import AtlasErrorState
    from "../../common/components/AtlasErrorState";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

import AtlasOrganizationsStats
    from "./AtlasOrganizationsStats";

import AtlasOrganizationsToolbar
    from "./AtlasOrganizationsToolbar";

import AtlasOrganizationsTable
    from "./AtlasOrganizationsTable";

import DeleteAtlasOrganizationDialog
    from "./DeleteAtlasOrganizationDialog";

import {
    useAtlasOrganizationsPage,
} from "../hooks/useAtlasOrganizationsPage";


// ==================================================
// PROPS
// ==================================================

interface AtlasOrganizationsWorkspaceProps {

    accountId?: string;

    showStats?: boolean;

    embedded?: boolean;

}


// ==================================================
// WORKSPACE
// ==================================================

function OrganizationsWorkspaceContent({

    accountId,

    showStats = true,

    embedded = false,

}: AtlasOrganizationsWorkspaceProps) {

    const state = useAtlasOrganizationsPage({

        fixedAccountId: accountId,

    });


    return (

        <div className="space-y-6">

            {/* Header */}

            <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

                <div className="flex items-start gap-3">

                    {!embedded && (

                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-emerald-500/10">

                            <Building2 className="size-6 text-emerald-600 dark:text-emerald-400" />

                        </div>

                    )}

                    <div className="space-y-1">

                        <h1 className={
                            embedded
                                ? "text-lg font-semibold"
                                : "text-2xl font-semibold tracking-tight"
                        }>

                            {embedded
                                ? "Organizations"
                                : "MongoDB Atlas Organizations"}

                        </h1>

                        <p className="text-sm text-muted-foreground">

                            {accountId

                                ? "Manage organizations belonging to this Atlas account."

                                : "Manage organizations across your configured Atlas accounts."}

                        </p>

                    </div>

                </div>


                {/* Header Actions */}

                <div className="flex flex-wrap items-center gap-2">

                    <Button
                        variant="outline"
                        disabled={state.isRefreshing}
                        onClick={() => void state.handleRefresh()}
                    >

                        {state.isRefreshing ? (

                            <Loader2 className="mr-2 size-4 animate-spin" />

                        ) : (

                            <RefreshCw className="mr-2 size-4" />

                        )}

                        Refresh

                    </Button>


                    <AtlasSyncButton
                        label={
                            state.accountId === "ALL"
                                ? "Sync All Organizations"
                                : "Sync Account Organizations"
                        }
                        loadingLabel="Synchronizing..."
                        isSyncing={state.isSyncingAll}
                        disabled={state.isOperationInProgress}
                        onSync={state.handleSyncAllOrganizations}
                    />

                </div>

            </div>


            {/* Summary Error */}

            {showStats && state.isSummaryError && (

                <Alert variant="destructive">

                    <AlertCircle className="size-4" />

                    <AlertTitle>
                        Organization statistics unavailable
                    </AlertTitle>

                    <AlertDescription>

                        <div className="flex flex-wrap items-center justify-between gap-3">

                            <span>

                                {getAtlasErrorMessage(

                                    state.summaryError,

                                    "Unable to load organization statistics.",

                                )}

                            </span>

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={state.isSummaryFetching}
                                onClick={() =>
                                    void state.refetchSummary()
                                }
                            >
                                Retry
                            </Button>

                        </div>

                    </AlertDescription>

                </Alert>

            )}


            {/* Statistics */}

            {showStats && (

                <AtlasOrganizationsStats
                    summary={
                        state.isSummaryError
                            ? undefined
                            : state.summary
                    }
                    isLoading={
                        state.isSummaryLoading

                        || (
                            state.isSummaryFetching
                            && !state.summary
                        )
                    }
                />

            )}


            {/* Organizations Table Workspace */}

            <Card>

                <CardContent className="space-y-4 p-4 sm:p-6">

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div>

                            <h2 className="text-lg font-semibold">
                                Atlas Organizations
                            </h2>

                            <p className="text-xs text-muted-foreground">

                                Imported organization records
                                and synchronization status.

                            </p>

                        </div>


                        {(

                            state.isOrganizationsFetching

                            || state.isSearching

                        ) && (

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

                    <AtlasOrganizationsToolbar

                        search={state.search}

                        accountId={state.accountId}

                        resourceStatus={state.resourceStatus}

                        syncStatus={state.syncStatus}

                        hideAccountFilter={Boolean(accountId)}

                        onSearchChange={state.setSearch}

                        onAccountChange={state.handleAccountChange}

                        onResourceStatusChange={
                            state.handleResourceStatusChange
                        }

                        onSyncStatusChange={
                            state.handleSyncStatusChange
                        }

                        onReset={state.handleResetFilters}

                    />


                    {/* Error or Table */}

                    {state.isOrganizationsError ? (

                        <AtlasErrorState

                            title="Unable to load organizations"

                            error={state.organizationsError}

                            isRetrying={state.isOrganizationsFetching}

                            onRetry={() =>
                                void state.refetchOrganizations()
                            }

                        />

                    ) : (

                        <AtlasOrganizationsTable

                            data={state.organizationsData}

                            page={state.page}

                            pageSize={state.pageSize}

                            isLoading={

                                state.isOrganizationsLoading

                                || (

                                    state.isOrganizationsFetching

                                    && !state.organizationsData

                                )

                            }

                            isFetching={

                                state.isOrganizationsFetching

                                || state.isSearching

                            }

                            isSyncingAll={state.isSyncingAll}

                            syncingOrganizationId={
                                state.syncingOrganizationId
                            }

                            deletingOrganizationId={
                                state.deletingOrganizationId
                            }

                            hideAccountColumn={Boolean(accountId)}

                            hasFilters={state.hasFilters}

                            onView={state.handleViewOrganization}

                            onSync={state.handleSyncOrganization}

                            onDelete={state.handleOpenDeleteDialog}

                            onPageChange={state.handlePageChange}

                            onPageSizeChange={state.handlePageSizeChange}

                            onResetFilters={state.handleResetFilters}

                        />

                    )}

                </CardContent>

            </Card>


            {/* Delete Dialog */}

            <DeleteAtlasOrganizationDialog

                open={Boolean(state.selectedOrganization)}

                organization={state.selectedOrganization}

                isDeleting={Boolean(state.deletingOrganizationId)}

                error={state.deleteError}

                onOpenChange={state.handleDeleteDialogOpenChange}

                onConfirm={state.handleDeleteOrganization}

            />

        </div>

    );

}


// ==================================================
// EXPORTED WORKSPACE
// ==================================================

export default function AtlasOrganizationsWorkspace(

    props: AtlasOrganizationsWorkspaceProps,

) {

    return (

        <OrganizationsWorkspaceContent

            key={props.accountId ?? "ALL"}

            {...props}

        />

    );

}