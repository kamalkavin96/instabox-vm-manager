import {
    FolderTree,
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

import AtlasSyncButton
    from "../../common/components/AtlasSyncButton";

import AtlasErrorState
    from "../../common/components/AtlasErrorState";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

import AtlasProjectsStats
    from "./AtlasProjectsStats";

import AtlasProjectsToolbar
    from "./AtlasProjectsToolbar";

import AtlasProjectsTable
    from "./AtlasProjectsTable";
import DeleteAtlasProjectDialog from "./DeleteAtlasProjectDialog";

import {
    useAtlasProjectsPage,
} from "../hooks/useAtlasProjectsPage";


// ==================================================
// PROPS
// ==================================================

interface AtlasProjectsWorkspaceProps {
    accountId?: string;
    organizationId?: string;
    showStats?: boolean;
    embedded?: boolean;
}


// ==================================================
// WORKSPACE CONTENT
// ==================================================

function ProjectsWorkspaceContent({
    accountId,
    organizationId,
    showStats = true,
    embedded = false,
}: AtlasProjectsWorkspaceProps) {

    const state = useAtlasProjectsPage({
        fixedAccountId: accountId,
        fixedOrganizationId: organizationId,
    });

    const hideAccount = Boolean(
        accountId || organizationId,
    );

    const hideOrganization = Boolean(
        organizationId,
    );

    const description = organizationId
        ? "Manage projects belonging to this Atlas organization."
        : accountId
            ? "Manage projects belonging to this Atlas account."
            : "Manage projects across your configured Atlas accounts.";

    const syncLabel =
        state.organizationId !== "ALL"
            ? "Sync Organization Projects"
            : state.accountId !== "ALL"
                ? "Sync Account Projects"
                : "Sync All Projects";

    return (
        <div className="space-y-6">

            {/* ================================== */}
            {/* HEADER                             */}
            {/* ================================== */}

            <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

                <div className="flex items-start gap-3">

                    {!embedded && (
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-emerald-500/10">
                            <FolderTree className="size-6 text-emerald-600 dark:text-emerald-400" />
                        </div>
                    )}

                    <div className="space-y-1">

                        {embedded ? (
                            <h2 className="text-lg font-semibold">
                                Projects
                            </h2>
                        ) : (
                            <h1 className="text-2xl font-semibold tracking-tight">
                                MongoDB Atlas Projects
                            </h1>
                        )}

                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>

                    </div>

                </div>

                {/* Header Actions */}

                <div className="flex flex-wrap items-center gap-2">

                    <Button
                        variant="outline"
                        disabled={state.isRefreshing}
                        onClick={() =>
                            void state.handleRefresh()
                        }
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
                        onSync={state.handleSyncAllProjects}
                    />

                </div>

            </div>

            {/* ================================== */}
            {/* SUMMARY ERROR                      */}
            {/* ================================== */}

            {showStats && state.isSummaryError && (
                <Alert variant="destructive">

                    <AlertCircle className="size-4" />

                    <AlertTitle>
                        Project statistics unavailable
                    </AlertTitle>

                    <AlertDescription>

                        <div className="flex flex-wrap items-center justify-between gap-3">

                            <span>
                                {getAtlasErrorMessage(
                                    state.summaryError,
                                    "Unable to load project statistics.",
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

            {/* ================================== */}
            {/* STATISTICS                         */}
            {/* ================================== */}

            {showStats && (
                <AtlasProjectsStats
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

            {/* ================================== */}
            {/* PROJECTS WORKSPACE                 */}
            {/* ================================== */}

            <Card>

                <CardContent className="space-y-4 p-4 sm:p-6">

                    {/* Section Header */}

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div>

                            <h2 className="text-lg font-semibold">
                                Atlas Projects
                            </h2>

                            <p className="text-xs text-muted-foreground">
                                Imported projects and synchronization status.
                            </p>

                        </div>

                        {(
                            state.isProjectsFetching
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

                    {/* Toolbar */}

                    <AtlasProjectsToolbar
                        search={state.search}
                        accountId={state.accountId}
                        organizationId={state.organizationId}
                        resourceStatus={state.resourceStatus}
                        syncStatus={state.syncStatus}
                        hideAccountFilter={hideAccount}
                        hideOrganizationFilter={hideOrganization}
                        scopeDisabled={state.isScopeDisabled}
                        onSearchChange={state.setSearch}
                        onAccountChange={state.handleAccountChange}
                        onOrganizationChange={
                            state.handleOrganizationChange
                        }
                        onResourceStatusChange={
                            state.handleResourceStatusChange
                        }
                        onSyncStatusChange={
                            state.handleSyncStatusChange
                        }
                        onReset={state.handleResetFilters}
                    />

                    {/* Error or Table */}

                    {state.isProjectsError ? (

                        <AtlasErrorState
                            title="Unable to load projects"
                            error={state.projectsError}
                            isRetrying={state.isProjectsFetching}
                            onRetry={() =>
                                void state.refetchProjects()
                            }
                        />

                    ) : (

                        <AtlasProjectsTable
                            data={state.projectsData}
                            page={state.page}
                            pageSize={state.pageSize}
                            isLoading={
                                state.isProjectsLoading
                                || (
                                    state.isProjectsFetching
                                    && !state.projectsData
                                )
                            }
                            isFetching={
                                state.isProjectsFetching
                                || state.isSearching
                            }
                            isSyncingAll={state.isSyncingAll}
                            syncingProjectId={state.syncingProjectId}
                            deletingProjectId={state.deletingProjectId}
                            hideAccountColumn={hideAccount}
                            hideOrganizationColumn={hideOrganization}
                            hasFilters={state.hasFilters}
                            onView={state.handleViewProject}
                            onSync={state.handleSyncProject}
                            onDelete={state.handleOpenDeleteDialog}
                            onPageChange={state.handlePageChange}
                            onPageSizeChange={state.handlePageSizeChange}
                            onResetFilters={state.handleResetFilters}
                        />

                    )}

                </CardContent>

            </Card>

            {/* ================================== */}
            {/* DELETE DIALOG                      */}
            {/* ================================== */}

            <DeleteAtlasProjectDialog
                open={Boolean(state.selectedProject)}
                project={state.selectedProject}
                isDeleting={Boolean(state.deletingProjectId)}
                error={state.deleteError}
                onOpenChange={state.handleDeleteDialogOpenChange}
                onConfirm={state.handleDeleteProject}
            />

        </div>
    );
}


// ==================================================
// EXPORTED WORKSPACE
// ==================================================

export default function AtlasProjectsWorkspace(
    props: AtlasProjectsWorkspaceProps,
) {

    return (
        <ProjectsWorkspaceContent
            key={`${props.accountId ?? "ALL"}:${props.organizationId ?? "ALL"}`}
            {...props}
        />
    );
}