import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import {
    useGetAtlasClustersQuery,
    useGetAtlasClustersSummaryQuery,
    useSyncAtlasClusterMutation,
    useSyncAllAtlasClustersMutation,
    useDeleteAtlasClusterMutation,
} from "../api/atlasClusterApi";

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

import {
    DEFAULT_CLUSTER_FILTERS,
} from "../components/AtlasClustersToolbar";

import type {
    AtlasClusterFilters,
} from "../components/AtlasClustersToolbar";

import type {
    AtlasClusterResponse,
    AtlasClusterListParams,
    AtlasClusterScope,
} from "../types/atlasCluster.types";

import type {
    AtlasClusterSyncResult,
} from "../../common/types/atlas.sync.types";


// ============================================================
// SYNC NOTIFICATION
// ============================================================

function notifySyncResult(
    result: AtlasClusterSyncResult,
    title: string,
    toastId: string | number,
) {

    const description =
        `Created: ${result.created} · `
        + `Updated: ${result.updated} · `
        + `Unavailable: ${result.unavailable} · `
        + `Failed: ${result.failed}`;

    const options = {
        id: toastId,
        description,
    };

    const successful =
        result.created + result.updated + result.unavailable;

    if (result.failed > 0 && successful === 0) {

        toast.error(`${title}: synchronization failed.`, options);

    } else if (result.failed > 0) {

        toast.warning(`${title}: partially synchronized.`, options);

    } else if (result.unavailable > 0) {

        toast.warning(`${title}: unavailable resources reported.`, options);

    } else if (successful === 0) {

        toast.info(`${title}: no resource changes reported.`, options);

    } else {

        toast.success(`${title}: synchronization completed.`, options);

    }
}


// ============================================================
// OPTIONS
// ============================================================

interface UseAtlasClustersPageOptions {
    fixedAccountId?: string;
    fixedOrganizationId?: string;
    fixedProjectId?: string;
    showStats?: boolean;
}


// ============================================================
// MAIN HOOK
// ============================================================

export function useAtlasClustersPage({
    fixedAccountId,
    fixedOrganizationId,
    fixedProjectId,
    showStats = true,
}: UseAtlasClustersPageOptions = {}) {

    const navigate = useNavigate();

    const [page, setPage] = useState<number>(ATLAS_DEFAULT_PAGE);

    const [pageSize, setPageSize] =
        useState<number>(ATLAS_DEFAULT_PAGE_SIZE);

    const [localFilters, setLocalFilters] =
        useState<AtlasClusterFilters>({
            ...DEFAULT_CLUSTER_FILTERS,
        });

    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [debouncedRegion, setDebouncedRegion] = useState("");

    const operationRef = useRef(false);

    const [isSyncingAll, setIsSyncingAll] = useState(false);

    const [syncingClusterId, setSyncingClusterId] =
        useState<string | null>(null);

    const [deletingClusterId, setDeletingClusterId] =
        useState<string | null>(null);

    const [selectedCluster, setSelectedCluster] =
        useState<AtlasClusterResponse | null>(null);

    const [deleteError, setDeleteError] =
        useState<string | null>(null);


    // ========================================================
    // EFFECTIVE FILTERS
    // ========================================================

    const filters: AtlasClusterFilters = {
        ...localFilters,
        accountId: fixedAccountId ?? localFilters.accountId,
        organizationId:
            fixedOrganizationId ?? localFilters.organizationId,
        projectId: fixedProjectId ?? localFilters.projectId,
    };

    const hideAccountFilter = Boolean(
        fixedAccountId || fixedOrganizationId || fixedProjectId,
    );

    const hideOrganizationFilter = Boolean(
        fixedOrganizationId || fixedProjectId,
    );

    const hideProjectFilter = Boolean(fixedProjectId);

    const hasFilters =
        Boolean(filters.search.trim())
        || Boolean(filters.regionName.trim())
        || (!hideAccountFilter && filters.accountId !== "ALL")
        || (!hideOrganizationFilter && filters.organizationId !== "ALL")
        || (!hideProjectFilter && filters.projectId !== "ALL")
        || filters.deploymentType !== "ALL"
        || filters.providerName !== "ALL"
        || filters.resourceStatus !== "ALL"
        || filters.syncStatus !== "ALL";


    // ========================================================
    // DEBOUNCED TEXT FILTERS
    // ========================================================

    useEffect(() => {

        const search = localFilters.search.trim();
        const region = localFilters.regionName.trim().toUpperCase();

        if (
            search === debouncedSearch
            && region === debouncedRegion
        ) {
            return;
        }

        const timeout = setTimeout(() => {
            setDebouncedSearch(search);
            setDebouncedRegion(region);
            setPage(ATLAS_DEFAULT_PAGE);
        }, 400);

        return () => clearTimeout(timeout);

    }, [
        localFilters.search,
        localFilters.regionName,
        debouncedSearch,
        debouncedRegion,
    ]);


    // ========================================================
    // RESOURCE SCOPE
    // ========================================================

    const {
        accountId,
        organizationId,
        projectId,
        deploymentType,
        providerName,
        resourceStatus,
        syncStatus,
    } = filters;

    const scope = useMemo<AtlasClusterScope>(
        () => ({
            ...(accountId !== "ALL" ? { accountId } : {}),
            ...(organizationId !== "ALL" ? { organizationId } : {}),
            ...(projectId !== "ALL" ? { projectId } : {}),
        }),
        [accountId, organizationId, projectId],
    );


    // ========================================================
    // QUERY PARAMETERS
    // ========================================================

    const queryParams = useMemo<AtlasClusterListParams>(
        () => ({
            ...scope,
            page,
            size: pageSize,
            search: debouncedSearch || undefined,
            sortBy: ATLAS_DEFAULT_SORT_BY,
            sortDirection: ATLAS_DEFAULT_SORT_DIRECTION,
            deploymentType:
                deploymentType === "ALL" ? undefined : deploymentType,
            providerName:
                providerName === "ALL" ? undefined : providerName,
            regionName: debouncedRegion || undefined,
            resourceStatus:
                resourceStatus === "ALL" ? undefined : resourceStatus,
            syncStatus:
                syncStatus === "ALL" ? undefined : syncStatus,
        }),
        [
            scope,
            page,
            pageSize,
            debouncedSearch,
            debouncedRegion,
            deploymentType,
            providerName,
            resourceStatus,
            syncStatus,
        ],
    );


    // ========================================================
    // QUERIES
    // ========================================================

    const {
        currentData: clustersData,
        isLoading: isClustersLoading,
        isFetching: isClustersFetching,
        isError: isClustersError,
        error: clustersError,
        refetch: refetchClusters,
    } = useGetAtlasClustersQuery(
        queryParams,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const {
        currentData: summary,
        isLoading: isSummaryLoading,
        isFetching: isSummaryFetching,
        isError: isSummaryError,
        error: summaryError,
        refetch: refetchSummary,
    } = useGetAtlasClustersSummaryQuery(
        scope,
        {
            skip: !showStats,
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );


    // ========================================================
    // MUTATIONS
    // ========================================================

    const [syncCluster] = useSyncAtlasClusterMutation();

    const [syncAllClusters] = useSyncAllAtlasClustersMutation();

    const [deleteCluster] = useDeleteAtlasClusterMutation();


    // ========================================================
    // DERIVED STATE
    // ========================================================

    const isRefreshing =
        isClustersFetching || isSummaryFetching;

    const isSearching =
        filters.search.trim() !== debouncedSearch
        || filters.regionName.trim().toUpperCase() !== debouncedRegion;

    const isOperationInProgress =
        isSyncingAll
        || Boolean(syncingClusterId)
        || Boolean(deletingClusterId);

    const isScopeDisabled =
        isOperationInProgress || Boolean(selectedCluster);


    // ========================================================
    // PAGE CORRECTION
    // ========================================================

    useEffect(() => {

        if (!clustersData || isClustersFetching) {
            return;
        }

        const lastPage = Math.max(0, clustersData.totalPages - 1);

        if (page > lastPage) {
            setPage(lastPage);
        }

    }, [clustersData, isClustersFetching, page]);


    // ========================================================
    // FILTER HANDLERS
    // ========================================================

    const handleFiltersChange = (
        patch: Partial<AtlasClusterFilters>,
    ) => {

        const changesScope =
            "accountId" in patch
            || "organizationId" in patch
            || "projectId" in patch;

        if (
            changesScope
            && (operationRef.current || selectedCluster)
        ) {
            return;
        }

        const nextPatch = { ...patch };

        if (hideAccountFilter) {
            delete nextPatch.accountId;
        }

        if (hideOrganizationFilter) {
            delete nextPatch.organizationId;
        }

        if (hideProjectFilter) {
            delete nextPatch.projectId;
        }

        setLocalFilters(previous => ({
            ...previous,
            ...nextPatch,
        }));

        if (
            Object.keys(nextPatch).some(
                key => key !== "search" && key !== "regionName",
            )
        ) {
            setPage(ATLAS_DEFAULT_PAGE);
        }
    };

    const handleResetFilters = () => {

        if (operationRef.current || selectedCluster) {
            return;
        }

        setLocalFilters({ ...DEFAULT_CLUSTER_FILTERS });
        setDebouncedSearch("");
        setDebouncedRegion("");
        setPage(ATLAS_DEFAULT_PAGE);
    };

    const handlePageChange = (nextPage: number) => {
        setPage(Math.max(0, nextPage));
    };

    const handlePageSizeChange = (size: number) => {
        setPageSize(size);
        setPage(ATLAS_DEFAULT_PAGE);
    };


    // ========================================================
    // REFRESH
    // ========================================================

    const handleRefresh = async () => {

        const requests = [
            refetchClusters().unwrap(),
        ];

        const results = await Promise.allSettled([
            ...requests,
            ...(showStats ? [refetchSummary().unwrap()] : []),
        ]);

        const failed = results.filter(
            result => result.status === "rejected",
        ).length;

        if (failed === 0) {

            toast.success("Atlas clusters refreshed.");

        } else if (failed === results.length) {

            toast.error("Unable to refresh Atlas clusters.");

        } else {

            toast.warning("Some cluster data could not be refreshed.");

        }
    };


    // ========================================================
    // VIEW CLUSTER
    // ========================================================

    const handleViewCluster = (cluster: AtlasClusterResponse) => {
        navigate(ATLAS_ROUTES.CLUSTER_DETAILS(cluster.id));
    };


    // ========================================================
    // INDIVIDUAL SYNCHRONIZATION
    // ========================================================

    const handleSyncCluster = async (
        cluster: AtlasClusterResponse,
    ) => {

        if (
            operationRef.current
            || selectedCluster
            || cluster.syncStatus === "SYNCING"
        ) {
            return;
        }

        operationRef.current = true;
        setSyncingClusterId(cluster.id);

        const toastId = toast.loading(
            `Synchronizing ${cluster.clusterName}...`,
        );

        try {

            const result = await syncCluster(cluster.id).unwrap();

            notifySyncResult(
                result,
                cluster.clusterName,
                toastId,
            );

        } catch (error: unknown) {

            toast.error(
                getAtlasErrorMessage(
                    error,
                    "Unable to synchronize cluster.",
                ),
                { id: toastId },
            );

        } finally {

            setSyncingClusterId(null);
            operationRef.current = false;

        }
    };


    // ========================================================
    // BULK SYNCHRONIZATION
    // ========================================================

    const handleSyncAllClusters = async () => {

        if (operationRef.current || selectedCluster) {
            return;
        }

        operationRef.current = true;
        setIsSyncingAll(true);

        const title =
            projectId !== "ALL"
                ? "Project clusters"
                : organizationId !== "ALL"
                    ? "Organization clusters"
                    : accountId !== "ALL"
                        ? "Account clusters"
                        : "All clusters";

        const toastId = toast.loading(
            `Synchronizing ${title.toLowerCase()}...`,
        );

        try {

            const result = await syncAllClusters(scope).unwrap();

            notifySyncResult(result, title, toastId);

        } catch (error: unknown) {

            toast.error(
                getAtlasErrorMessage(
                    error,
                    "Unable to synchronize clusters.",
                ),
                { id: toastId },
            );

        } finally {

            setIsSyncingAll(false);
            operationRef.current = false;

        }
    };


    // ========================================================
    // DELETE DIALOG
    // ========================================================

    const handleOpenDeleteDialog = (
        cluster: AtlasClusterResponse,
    ) => {

        if (
            operationRef.current
            || cluster.syncStatus === "SYNCING"
        ) {
            return;
        }

        setDeleteError(null);
        setSelectedCluster(cluster);
    };

    const handleDeleteDialogOpenChange = (open: boolean) => {

        if (operationRef.current) {
            return;
        }

        if (!open) {
            setSelectedCluster(null);
            setDeleteError(null);
        }
    };


    // ========================================================
    // DELETE CLUSTER
    // ========================================================

    const handleDeleteCluster = async () => {

        if (!selectedCluster || operationRef.current) {
            return;
        }

        const cluster = selectedCluster;

        operationRef.current = true;
        setDeletingClusterId(cluster.id);
        setDeleteError(null);

        try {

            const result = await deleteCluster(cluster.id).unwrap();

            if (!result.success) {

                setDeleteError(
                    result.message || "Unable to remove cluster.",
                );

                return;
            }

            toast.success(
                `${cluster.clusterName} removed locally.`,
                {
                    description:
                        `Connection profiles removed: ${result.deletedConnections}`,
                },
            );

            setSelectedCluster(null);

        } catch (error: unknown) {

            const message = getAtlasErrorMessage(
                error,
                "Unable to remove cluster.",
            );

            setDeleteError(message);
            toast.error(message);

        } finally {

            setDeletingClusterId(null);
            operationRef.current = false;

        }
    };


    // ========================================================
    // RETURN
    // ========================================================

    return {

        clustersData,
        summary,

        isClustersLoading,
        isClustersFetching,
        isClustersError,
        clustersError,

        isSummaryLoading,
        isSummaryFetching,
        isSummaryError,
        summaryError,

        isRefreshing,
        isSearching,

        page,
        pageSize,
        handlePageChange,
        handlePageSizeChange,

        filters,
        hasFilters,
        hideAccountFilter,
        hideOrganizationFilter,
        hideProjectFilter,

        handleFiltersChange,
        handleResetFilters,

        selectedCluster,
        deleteError,
        handleOpenDeleteDialog,
        handleDeleteDialogOpenChange,
        handleDeleteCluster,

        syncingClusterId,
        deletingClusterId,
        isSyncingAll,
        isOperationInProgress,
        isScopeDisabled,

        handleSyncCluster,
        handleSyncAllClusters,
        handleRefresh,
        handleViewCluster,

        refetchClusters,
        refetchSummary,

    };
}
