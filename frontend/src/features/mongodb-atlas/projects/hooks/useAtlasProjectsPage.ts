import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import {
    useGetAtlasProjectsQuery,
    useGetAtlasProjectsSummaryQuery,
    useSyncAtlasProjectMutation,
    useSyncAllAtlasProjectsMutation,
    useDeleteAtlasProjectMutation,
} from "../api/atlasProjectApi";

import {
    ATLAS_DEFAULT_PAGE,
    ATLAS_DEFAULT_PAGE_SIZE,
    ATLAS_DEFAULT_SORT_BY,
    ATLAS_DEFAULT_SORT_DIRECTION,
} from "../../common/constants/atlas.constants";

import {
    ATLAS_ROUTES,
} from "../../common/constants/atlas.routes";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

import type {
    AtlasProjectResponse,
    AtlasProjectListParams,
    AtlasProjectScope,
} from "../types/atlasProject.types";

import type {
    AtlasProjectSyncResult,
} from "../../common/types/atlas.sync.types";

import type {
    AtlasProjectStatusFilter,
    AtlasProjectSyncFilter,
} from "../components/AtlasProjectsToolbar";


// ==================================================
// SYNCHRONIZATION NOTIFICATION
// ==================================================

function notifySyncResult(
    result: AtlasProjectSyncResult,
    title: string,
    toastId: string | number,
) {

    const resources = [
        result.projects,
        result.clusters,
    ];

    const totals = resources.reduce(
        (total, resource) => ({
            created:
                total.created + resource.created,
            updated:
                total.updated + resource.updated,
            unavailable:
                total.unavailable + resource.unavailable,
            failed:
                total.failed + resource.failed,
        }),
        {
            created: 0,
            updated: 0,
            unavailable: 0,
            failed: 0,
        },
    );

    const description =
        `Created: ${totals.created} · `
        + `Updated: ${totals.updated} · `
        + `Unavailable: ${totals.unavailable} · `
        + `Failed: ${totals.failed}`;

    const successful =
        totals.created
        + totals.updated
        + totals.unavailable;

    const options = {
        id: toastId,
        description,
    };

    if (totals.failed > 0 && successful === 0) {

        toast.error(
            `${title}: synchronization failed.`,
            options,
        );

    } else if (totals.failed > 0) {

        toast.warning(
            `${title}: partially synchronized.`,
            options,
        );

    } else if (totals.unavailable > 0) {

        toast.warning(
            `${title}: unavailable resources reported.`,
            options,
        );

    } else if (successful === 0) {

        toast.info(
            `${title}: no resource changes reported.`,
            options,
        );

    } else {

        toast.success(
            `${title}: synchronization completed.`,
            options,
        );

    }
}


// ==================================================
// HOOK OPTIONS
// ==================================================

interface UseAtlasProjectsPageOptions {
    fixedAccountId?: string;
    fixedOrganizationId?: string;
}


// ==================================================
// MAIN HOOK
// ==================================================

export function useAtlasProjectsPage({
    fixedAccountId,
    fixedOrganizationId,
}: UseAtlasProjectsPageOptions = {}) {

    const navigate = useNavigate();

    // ==============================================
    // PAGINATION
    // ==============================================

    const [page, setPage] = useState<number>(
        ATLAS_DEFAULT_PAGE,
    );

    const [pageSize, setPageSize] = useState<number>(
        ATLAS_DEFAULT_PAGE_SIZE,
    );


    // ==============================================
    // SEARCH
    // ==============================================

    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    useEffect(() => {

        if (search.trim() === debouncedSearch) {
            return;
        }

        const timeout = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(ATLAS_DEFAULT_PAGE);
        }, 400);

        return () => clearTimeout(timeout);

    }, [search, debouncedSearch]);


    // ==============================================
    // FILTERS
    // ==============================================

    const [selectedAccountId, setSelectedAccountId] =
        useState("ALL");

    const [
        selectedOrganizationId,
        setSelectedOrganizationId,
    ] = useState("ALL");

    const [resourceStatus, setResourceStatus] =
        useState<AtlasProjectStatusFilter>("ALL");

    const [syncStatus, setSyncStatus] =
        useState<AtlasProjectSyncFilter>("ALL");

    const accountId =
        fixedAccountId ?? selectedAccountId;

    const organizationId =
        fixedOrganizationId ?? selectedOrganizationId;

    const hasFilters =
        Boolean(search.trim())
        || (
            !fixedAccountId
            && !fixedOrganizationId
            && accountId !== "ALL"
        )
        || (
            !fixedOrganizationId
            && organizationId !== "ALL"
        )
        || resourceStatus !== "ALL"
        || syncStatus !== "ALL";


    // ==============================================
    // OPERATION STATE
    // ==============================================

    const operationRef = useRef(false);

    const [isSyncingAll, setIsSyncingAll] =
        useState(false);

    const [syncingProjectId, setSyncingProjectId] =
        useState<string | null>(null);

    const [deletingProjectId, setDeletingProjectId] =
        useState<string | null>(null);


    // ==============================================
    // DELETE DIALOG
    // ==============================================

    const [selectedProject, setSelectedProject] =
        useState<AtlasProjectResponse | null>(null);

    const [deleteError, setDeleteError] =
        useState<string | null>(null);


    // ==============================================
    // RESOURCE SCOPE
    // ==============================================

    const scope = useMemo<AtlasProjectScope>(
        () => ({
            ...(accountId !== "ALL"
                ? { accountId }
                : {}),
            ...(organizationId !== "ALL"
                ? { organizationId }
                : {}),
        }),
        [accountId, organizationId],
    );


    // ==============================================
    // QUERY PARAMETERS
    // ==============================================

    const queryParams = useMemo<AtlasProjectListParams>(
        () => ({
            ...scope,
            page,
            size: pageSize,
            search: debouncedSearch || undefined,
            sortBy: ATLAS_DEFAULT_SORT_BY,
            sortDirection: ATLAS_DEFAULT_SORT_DIRECTION,
            resourceStatus:
                resourceStatus === "ALL"
                    ? undefined
                    : resourceStatus,
            syncStatus:
                syncStatus === "ALL"
                    ? undefined
                    : syncStatus,
        }),
        [
            scope,
            page,
            pageSize,
            debouncedSearch,
            resourceStatus,
            syncStatus,
        ],
    );


    // ==============================================
    // PROJECTS QUERY
    // ==============================================

    const {
        currentData: projectsData,
        isLoading: isProjectsLoading,
        isFetching: isProjectsFetching,
        isError: isProjectsError,
        error: projectsError,
        refetch: refetchProjects,
    } = useGetAtlasProjectsQuery(
        queryParams,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );


    // ==============================================
    // SUMMARY QUERY
    // ==============================================

    const {
        currentData: summary,
        isLoading: isSummaryLoading,
        isFetching: isSummaryFetching,
        isError: isSummaryError,
        error: summaryError,
        refetch: refetchSummary,
    } = useGetAtlasProjectsSummaryQuery(
        scope,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );


    // ==============================================
    // MUTATIONS
    // ==============================================

    const [syncProject] =
        useSyncAtlasProjectMutation();

    const [syncAllProjects] =
        useSyncAllAtlasProjectsMutation();

    const [deleteProject] =
        useDeleteAtlasProjectMutation();


    // ==============================================
    // DERIVED STATE
    // ==============================================

    const isRefreshing =
        isProjectsFetching
        || isSummaryFetching;

    const isSearching =
        search.trim() !== debouncedSearch;

    const isOperationInProgress =
        isSyncingAll
        || Boolean(syncingProjectId)
        || Boolean(deletingProjectId);

    const isScopeDisabled =
        isOperationInProgress
        || Boolean(selectedProject);


    // ==============================================
    // CORRECT INVALID PAGE
    // ==============================================

    useEffect(() => {

        if (!projectsData || isProjectsFetching) {
            return;
        }

        const lastPage = Math.max(
            0,
            projectsData.totalPages - 1,
        );

        if (page > lastPage) {
            setPage(lastPage);
        }

    }, [
        projectsData,
        isProjectsFetching,
        page,
    ]);


    // ==============================================
    // ACCOUNT FILTER
    // ==============================================

    const handleAccountChange = (value: string) => {

        if (
            fixedAccountId
            || fixedOrganizationId
            || operationRef.current
            || selectedProject
        ) {
            return;
        }

        setSelectedAccountId(value);

        // Reset dependent organization filter
        setSelectedOrganizationId("ALL");

        setPage(ATLAS_DEFAULT_PAGE);
    };


    // ==============================================
    // ORGANIZATION FILTER
    // ==============================================

    const handleOrganizationChange = (
        value: string,
    ) => {

        if (
            fixedOrganizationId
            || operationRef.current
            || selectedProject
        ) {
            return;
        }

        setSelectedOrganizationId(value);
        setPage(ATLAS_DEFAULT_PAGE);
    };


    // ==============================================
    // STATUS FILTERS
    // ==============================================

    const handleResourceStatusChange = (
        value: AtlasProjectStatusFilter,
    ) => {
        setResourceStatus(value);
        setPage(ATLAS_DEFAULT_PAGE);
    };

    const handleSyncStatusChange = (
        value: AtlasProjectSyncFilter,
    ) => {
        setSyncStatus(value);
        setPage(ATLAS_DEFAULT_PAGE);
    };


    // ==============================================
    // RESET FILTERS
    // ==============================================

    const handleResetFilters = () => {

        if (operationRef.current || selectedProject) {
            return;
        }

        setSearch("");
        setDebouncedSearch("");

        if (!fixedAccountId && !fixedOrganizationId) {
            setSelectedAccountId("ALL");
        }

        if (!fixedOrganizationId) {
            setSelectedOrganizationId("ALL");
        }

        setResourceStatus("ALL");
        setSyncStatus("ALL");
        setPage(ATLAS_DEFAULT_PAGE);
    };


    // ==============================================
    // PAGINATION
    // ==============================================

    const handlePageChange = (nextPage: number) => {
        setPage(Math.max(0, nextPage));
    };

    const handlePageSizeChange = (size: number) => {
        setPageSize(size);
        setPage(ATLAS_DEFAULT_PAGE);
    };


    // ==============================================
    // REFRESH
    // ==============================================

    const handleRefresh = async () => {

        const results = await Promise.allSettled([
            refetchProjects().unwrap(),
            refetchSummary().unwrap(),
        ]);

        const failed = results.filter(
            result => result.status === "rejected",
        ).length;

        if (failed === 0) {

            toast.success("Atlas projects refreshed.");

        } else if (failed === results.length) {

            toast.error("Unable to refresh Atlas projects.");

        } else {

            toast.warning(
                "Some project data could not be refreshed.",
            );

        }
    };


    // ==============================================
    // VIEW PROJECT
    // ==============================================

    const handleViewProject = (
        project: AtlasProjectResponse,
    ) => {

        navigate(
            ATLAS_ROUTES.PROJECT_DETAILS(project.id),
        );
    };


    // ==============================================
    // SYNC INDIVIDUAL PROJECT
    // ==============================================

    const handleSyncProject = async (
        project: AtlasProjectResponse,
    ) => {

        if (
            operationRef.current
            || selectedProject
            || project.syncStatus === "SYNCING"
        ) {
            return;
        }

        operationRef.current = true;
        setSyncingProjectId(project.id);

        const toastId = toast.loading(
            `Synchronizing ${project.projectName}...`,
        );

        try {

            const result = await syncProject(
                project.id,
            ).unwrap();

            notifySyncResult(
                result,
                project.projectName,
                toastId,
            );

        } catch (error: unknown) {

            toast.error(
                getAtlasErrorMessage(
                    error,
                    "Unable to synchronize project.",
                ),
                { id: toastId },
            );

        } finally {

            setSyncingProjectId(null);
            operationRef.current = false;

        }
    };


    // ==============================================
    // SYNC ALL PROJECTS
    // ==============================================

    const handleSyncAllProjects = async () => {

        if (operationRef.current || selectedProject) {
            return;
        }

        operationRef.current = true;
        setIsSyncingAll(true);

        const title =
            organizationId !== "ALL"
                ? "Organization projects"
                : accountId !== "ALL"
                    ? "Account projects"
                    : "All projects";

        const toastId = toast.loading(
            `Synchronizing ${title.toLowerCase()}...`,
        );

        try {

            const result = await syncAllProjects(
                scope,
            ).unwrap();

            notifySyncResult(
                result,
                title,
                toastId,
            );

        } catch (error: unknown) {

            toast.error(
                getAtlasErrorMessage(
                    error,
                    "Unable to synchronize projects.",
                ),
                { id: toastId },
            );

        } finally {

            setIsSyncingAll(false);
            operationRef.current = false;

        }
    };


    // ==============================================
    // OPEN DELETE DIALOG
    // ==============================================

    const handleOpenDeleteDialog = (
        project: AtlasProjectResponse,
    ) => {

        if (
            operationRef.current
            || project.syncStatus === "SYNCING"
        ) {
            return;
        }

        setDeleteError(null);
        setSelectedProject(project);
    };


    // ==============================================
    // CLOSE DELETE DIALOG
    // ==============================================

    const handleDeleteDialogOpenChange = (
        open: boolean,
    ) => {

        if (operationRef.current) {
            return;
        }

        if (!open) {
            setSelectedProject(null);
            setDeleteError(null);
        }
    };


    // ==============================================
    // DELETE PROJECT
    // ==============================================

    const handleDeleteProject = async () => {

        if (!selectedProject || operationRef.current) {
            return;
        }

        const project = selectedProject;

        operationRef.current = true;
        setDeletingProjectId(project.id);
        setDeleteError(null);

        try {

            const result = await deleteProject(
                project.id,
            ).unwrap();

            if (!result.success) {

                setDeleteError(
                    result.message
                    || "Unable to remove project.",
                );

                return;
            }

            toast.success(
                `${project.projectName} removed locally.`,
                {
                    description:
                        `Clusters: ${result.deletedClusters} · `
                        + `Connections: ${result.deletedConnections}`,
                },
            );

            setSelectedProject(null);

        } catch (error: unknown) {

            const message = getAtlasErrorMessage(
                error,
                "Unable to remove project.",
            );

            setDeleteError(message);
            toast.error(message);

        } finally {

            setDeletingProjectId(null);
            operationRef.current = false;

        }
    };


    // ==============================================
    // RETURN
    // ==============================================

    return {

        // Data

        projectsData,
        summary,

        // Query states

        isProjectsLoading,
        isProjectsFetching,
        isProjectsError,
        projectsError,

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

        // Filters

        search,
        setSearch,
        accountId,
        organizationId,
        resourceStatus,
        syncStatus,
        hasFilters,

        handleAccountChange,
        handleOrganizationChange,
        handleResourceStatusChange,
        handleSyncStatusChange,
        handleResetFilters,

        // Delete dialog

        selectedProject,
        deleteError,
        handleOpenDeleteDialog,
        handleDeleteDialogOpenChange,
        handleDeleteProject,

        // Operations

        syncingProjectId,
        deletingProjectId,
        isSyncingAll,
        isOperationInProgress,
        isScopeDisabled,

        handleSyncProject,
        handleSyncAllProjects,
        handleRefresh,
        handleViewProject,

        // Refetch

        refetchProjects,
        refetchSummary,

    };
}