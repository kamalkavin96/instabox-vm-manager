import {
    Server,
    RefreshCw,
    Loader2,
    AlertCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import {
    Alert,
    AlertTitle,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasSyncButton from "../../common/components/AtlasSyncButton";
import AtlasErrorState from "../../common/components/AtlasErrorState";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

import AtlasClustersStats from "./AtlasClustersStats";
import AtlasClustersToolbar from "./AtlasClustersToolbar";
import AtlasClustersTable from "./AtlasClustersTable";
import DeleteAtlasClusterDialog from "./DeleteAtlasClusterDialog";

import {
    useAtlasClustersPage,
} from "../hooks/useAtlasClustersPage";


// ============================================================
// PROPS
// ============================================================

interface AtlasClustersWorkspaceProps {
    accountId?: string;
    organizationId?: string;
    projectId?: string;
    showStats?: boolean;
    embedded?: boolean;
}


// ============================================================
// WORKSPACE CONTENT
// ============================================================

function ClustersWorkspaceContent({
    accountId,
    organizationId,
    projectId,
    showStats = true,
    embedded = false,
}: AtlasClustersWorkspaceProps) {

    const state = useAtlasClustersPage({
        fixedAccountId: accountId,
        fixedOrganizationId: organizationId,
        fixedProjectId: projectId,
        showStats,
    });

    const description =
        projectId
            ? "Manage clusters belonging to this Atlas project."
            : organizationId
                ? "Manage clusters belonging to this Atlas organization."
                : accountId
                    ? "Manage clusters belonging to this Atlas account."
                    : "Manage clusters across your configured Atlas accounts.";

    const syncLabel =
        state.filters.projectId !== "ALL"
            ? "Sync Project Clusters"
            : state.filters.organizationId !== "ALL"
                ? "Sync Organization Clusters"
                : state.filters.accountId !== "ALL"
                    ? "Sync Account Clusters"
                    : "Sync All Clusters";

    return (
        <div className="space-y-6">

            {/* HEADER */}

            <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

                <div className="flex items-start gap-3">

                    {!embedded && (
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-emerald-500/10">
                            <Server className="size-6 text-emerald-600 dark:text-emerald-400" />
                        </div>
                    )}

                    <div className="space-y-1">

                        {embedded ? (
                            <h2 className="text-lg font-semibold">
                                Clusters
                            </h2>
                        ) : (
                            <h1 className="text-2xl font-semibold tracking-tight">
                                MongoDB Atlas Clusters
                            </h1>
                        )}

                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>

                    </div>

                </div>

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
                        label={syncLabel}
                        loadingLabel="Synchronizing..."
                        isSyncing={state.isSyncingAll}
                        disabled={state.isScopeDisabled}
                        onSync={state.handleSyncAllClusters}
                    />

                </div>

            </div>

            {/* STATISTICS ERROR */}

            {showStats && state.isSummaryError && (
                <Alert variant="destructive">

                    <AlertCircle className="size-4" />

                    <AlertTitle>
                        Cluster statistics unavailable
                    </AlertTitle>

                    <AlertDescription>

                        <div className="flex flex-wrap items-center justify-between gap-3">

                            <span>
                                {getAtlasErrorMessage(
                                    state.summaryError,
                                    "Unable to load cluster statistics.",
                                )}
                            </span>

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={state.isSummaryFetching}
                                onClick={() => void state.refetchSummary()}
                            >
                                Retry
                            </Button>

                        </div>

                    </AlertDescription>

                </Alert>
            )}

            {/* STATISTICS */}

            {showStats && (
                <AtlasClustersStats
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

            {/* CLUSTERS WORKSPACE */}

            <Card>

                <CardContent className="space-y-4 p-4 sm:p-6">

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div>

                            <h2 className="text-lg font-semibold">
                                Atlas Clusters
                            </h2>

                            <p className="text-xs text-muted-foreground">
                                Imported deployments and synchronization status.
                            </p>

                        </div>

                        {(
                            state.isClustersFetching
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

                    <AtlasClustersToolbar
                        filters={state.filters}
                        hideAccountFilter={state.hideAccountFilter}
                        hideOrganizationFilter={state.hideOrganizationFilter}
                        hideProjectFilter={state.hideProjectFilter}
                        scopeDisabled={state.isScopeDisabled}
                        hasFilters={state.hasFilters}
                        onChange={state.handleFiltersChange}
                        onReset={state.handleResetFilters}
                    />

                    {state.isClustersError ? (

                        <AtlasErrorState
                            title="Unable to load clusters"
                            error={state.clustersError}
                            isRetrying={state.isClustersFetching}
                            onRetry={() => void state.refetchClusters()}
                        />

                    ) : (

                        <AtlasClustersTable
                            data={state.clustersData}
                            page={state.page}
                            pageSize={state.pageSize}
                            isLoading={
                                state.isClustersLoading
                                || (
                                    state.isClustersFetching
                                    && !state.clustersData
                                )
                            }
                            isFetching={
                                state.isClustersFetching
                                || state.isSearching
                            }
                            isSyncingAll={state.isSyncingAll}
                            syncingClusterId={state.syncingClusterId}
                            deletingClusterId={state.deletingClusterId}
                            hideAccountColumn={state.hideAccountFilter}
                            hideOrganizationColumn={state.hideOrganizationFilter}
                            hideProjectColumn={state.hideProjectFilter}
                            hasFilters={state.hasFilters}
                            onView={state.handleViewCluster}
                            onSync={state.handleSyncCluster}
                            onDelete={state.handleOpenDeleteDialog}
                            onPageChange={state.handlePageChange}
                            onPageSizeChange={state.handlePageSizeChange}
                            onResetFilters={state.handleResetFilters}
                        />

                    )}

                </CardContent>

            </Card>

            {/* DELETE DIALOG */}

            <DeleteAtlasClusterDialog
                open={Boolean(state.selectedCluster)}
                cluster={state.selectedCluster}
                isDeleting={Boolean(state.deletingClusterId)}
                error={state.deleteError}
                onOpenChange={state.handleDeleteDialogOpenChange}
                onConfirm={state.handleDeleteCluster}
            />

        </div>
    );
}


// ============================================================
// EXPORTED WORKSPACE
// ============================================================

export default function AtlasClustersWorkspace(
    props: AtlasClustersWorkspaceProps,
) {

    return (
        <ClustersWorkspaceContent
            key={[
                props.accountId ?? "ALL",
                props.organizationId ?? "ALL",
                props.projectId ?? "ALL",
            ].join(":")}
            {...props}
        />
    );
}
