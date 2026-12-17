import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    toast,
} from "sonner";

import {
    useGetAtlasOrganizationsQuery,
    useGetAtlasOrganizationsSummaryQuery,
    useSyncAtlasOrganizationMutation,
    useSyncAllAtlasOrganizationsMutation,
    useDeleteAtlasOrganizationMutation,
} from "../api/atlasOrganizationApi";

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
    AtlasOrganizationResponse,
    AtlasOrganizationListParams,
    AtlasOrganizationScope,
} from "../types/atlasOrganization.types";

import type {
    AtlasOrganizationSyncResult,
} from "../../common/types/atlas.sync.types";

import type {
    AtlasOrganizationStatusFilter,
    AtlasOrganizationSyncFilter,
} from "../components/AtlasOrganizationsToolbar";


// ==================================================
// SYNC RESULT NOTIFICATION
// ==================================================

function notifySyncResult(

    result: AtlasOrganizationSyncResult,

    title: string,

    toastId: string | number,

) {

    const resources = [

        result.organizations,

        result.projects,

        result.clusters,

    ];


    const totals = resources.reduce(

        (total, resource) => ({

            created: total.created + resource.created,

            updated: total.updated + resource.updated,

            unavailable:
                total.unavailable + resource.unavailable,

            failed: total.failed + resource.failed,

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


    if (totals.failed > 0 && successful === 0) {

        toast.error(`${title}: synchronization failed.`, {
            id: toastId,
            description,
        });

    } else if (totals.failed > 0) {

        toast.warning(`${title}: partially synchronized.`, {
            id: toastId,
            description,
        });

    } else if (successful === 0) {

        toast.info(`${title}: no resource changes reported.`, {
            id: toastId,
            description,
        });

    } else if (totals.unavailable > 0) {

        toast.warning(`${title}: synchronization completed with unavailable resources.`, {
            id: toastId,
            description,
        });

    } else {

        toast.success(`${title}: synchronization completed.`, {
            id: toastId,
            description,
        });

    }

}


// ==================================================
// HOOK OPTIONS
// ==================================================

interface UseAtlasOrganizationsPageOptions {

    fixedAccountId?: string;

}


// ==================================================
// MAIN HOOK
// ==================================================

export function useAtlasOrganizationsPage({

    fixedAccountId,

}: UseAtlasOrganizationsPageOptions = {}) {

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

    const [resourceStatus, setResourceStatus] =
        useState<AtlasOrganizationStatusFilter>("ALL");

    const [syncStatus, setSyncStatus] =
        useState<AtlasOrganizationSyncFilter>("ALL");


    const accountId = fixedAccountId ?? selectedAccountId;


    const hasFilters =

        Boolean(search.trim())

        || (!fixedAccountId && accountId !== "ALL")

        || resourceStatus !== "ALL"

        || syncStatus !== "ALL";


    // ==============================================
    // OPERATION STATE
    // ==============================================

    const operationRef = useRef(false);

    const [syncingOrganizationId, setSyncingOrganizationId] =
        useState<string | null>(null);

    const [deletingOrganizationId, setDeletingOrganizationId] =
        useState<string | null>(null);


    // ==============================================
    // DELETE DIALOG
    // ==============================================

    const [selectedOrganization, setSelectedOrganization] =
        useState<AtlasOrganizationResponse | null>(null);

    const [deleteError, setDeleteError] =
        useState<string | null>(null);


    // ==============================================
    // RESOURCE SCOPE
    // ==============================================

    const scope = useMemo<AtlasOrganizationScope>(

        () => accountId === "ALL"

            ? {}

            : { accountId },

        [accountId],

    );


    // ==============================================
    // LIST PARAMETERS
    // ==============================================

    const queryParams = useMemo<AtlasOrganizationListParams>(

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
    // ORGANIZATIONS QUERY
    // ==============================================

    const {

        currentData: organizationsData,

        isLoading: isOrganizationsLoading,

        isFetching: isOrganizationsFetching,

        isError: isOrganizationsError,

        error: organizationsError,

        refetch: refetchOrganizations,

    } = useGetAtlasOrganizationsQuery(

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

    } = useGetAtlasOrganizationsSummaryQuery(

        scope,

        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },

    );


    // ==============================================
    // MUTATIONS
    // ==============================================

    const [syncOrganization] =
        useSyncAtlasOrganizationMutation();


    const [

        syncAllOrganizations,

        {
            isLoading: isSyncingAll,
        },

    ] = useSyncAllAtlasOrganizationsMutation();


    const [deleteOrganization] =
        useDeleteAtlasOrganizationMutation();


    // ==============================================
    // DERIVED STATE
    // ==============================================

    const isRefreshing =

        isOrganizationsFetching

        || isSummaryFetching;


    const isSearching =

        search.trim() !== debouncedSearch;


    const isOperationInProgress =

        isSyncingAll

        || Boolean(syncingOrganizationId)

        || Boolean(deletingOrganizationId);


    // ==============================================
    // CORRECT INVALID PAGE
    // ==============================================

    useEffect(() => {

        if (
            !organizationsData
            || isOrganizationsFetching
        ) {
            return;
        }

        const lastPage = Math.max(

            0,

            organizationsData.totalPages - 1,

        );

        if (page > lastPage) {

            setPage(lastPage);

        }

    }, [
        organizationsData,
        isOrganizationsFetching,
        page,
    ]);


    // ==============================================
    // FILTER HANDLERS
    // ==============================================

    const handleAccountChange = (value: string) => {

        if (fixedAccountId || operationRef.current) {
            return;
        }

        setSelectedAccountId(value);

        setPage(ATLAS_DEFAULT_PAGE);

    };


    const handleResourceStatusChange = (

        value: AtlasOrganizationStatusFilter,

    ) => {

        setResourceStatus(value);

        setPage(ATLAS_DEFAULT_PAGE);

    };


    const handleSyncStatusChange = (

        value: AtlasOrganizationSyncFilter,

    ) => {

        setSyncStatus(value);

        setPage(ATLAS_DEFAULT_PAGE);

    };


    const handleResetFilters = () => {

        setSearch("");

        setDebouncedSearch("");

        if (!fixedAccountId && !operationRef.current) {

            setSelectedAccountId("ALL");

        }

        setResourceStatus("ALL");

        setSyncStatus("ALL");

        setPage(ATLAS_DEFAULT_PAGE);

    };


    // ==============================================
    // PAGINATION HANDLERS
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

            refetchOrganizations().unwrap(),

            refetchSummary().unwrap(),

        ]);


        const failed = results.filter(

            result => result.status === "rejected",

        ).length;


        if (failed === 0) {

            toast.success("Atlas organizations refreshed.");

        } else if (failed === results.length) {

            toast.error("Unable to refresh organizations.");

        } else {

            toast.warning("Some organization data could not be refreshed.");

        }

    };


    // ==============================================
    // VIEW ORGANIZATION
    // ==============================================

    const handleViewOrganization = (

        organization: AtlasOrganizationResponse,

    ) => {

        navigate(

            ATLAS_ROUTES.ORGANIZATION_DETAILS(
                organization.id,
            ),

        );

    };


    // ==============================================
    // SYNC INDIVIDUAL ORGANIZATION
    // ==============================================

    const handleSyncOrganization = async (

        organization: AtlasOrganizationResponse,

    ) => {

        if (

            operationRef.current

            || organization.syncStatus === "SYNCING"

        ) {
            return;
        }


        operationRef.current = true;

        setSyncingOrganizationId(organization.id);


        const toastId = toast.loading(

            `Synchronizing ${organization.organizationName}...`,

        );


        try {

            const result = await syncOrganization(

                organization.id,

            ).unwrap();


            notifySyncResult(

                result,

                organization.organizationName,

                toastId,

            );

        } catch (error: unknown) {

            toast.error(

                getAtlasErrorMessage(

                    error,

                    "Unable to synchronize organization.",

                ),

                { id: toastId },

            );

        } finally {

            setSyncingOrganizationId(null);

            operationRef.current = false;

        }

    };


    // ==============================================
    // SYNC ALL ORGANIZATIONS
    // ==============================================

    const handleSyncAllOrganizations = async () => {

        if (operationRef.current) {
            return;
        }

        operationRef.current = true;


        const title = accountId === "ALL"

            ? "All organizations"

            : "Account organizations";


        const toastId = toast.loading(

            `Synchronizing ${title.toLowerCase()}...`,

        );


        try {

            const result = await syncAllOrganizations(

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

                    "Unable to synchronize organizations.",

                ),

                { id: toastId },

            );

        } finally {

            operationRef.current = false;

        }

    };


    // ==============================================
    // OPEN DELETE DIALOG
    // ==============================================

    const handleOpenDeleteDialog = (

        organization: AtlasOrganizationResponse,

    ) => {

        if (

            operationRef.current

            || organization.syncStatus === "SYNCING"

        ) {
            return;
        }

        setDeleteError(null);

        setSelectedOrganization(organization);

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

            setSelectedOrganization(null);

            setDeleteError(null);

        }

    };


    // ==============================================
    // DELETE ORGANIZATION
    // ==============================================

    const handleDeleteOrganization = async () => {

        if (

            !selectedOrganization

            || operationRef.current

        ) {
            return;
        }


        const organization = selectedOrganization;

        operationRef.current = true;

        setDeletingOrganizationId(organization.id);

        setDeleteError(null);


        try {

            const result = await deleteOrganization(

                organization.id,

            ).unwrap();


            if (!result.success) {

                setDeleteError(

                    result.message

                    || "Unable to remove organization.",

                );

                return;

            }


            toast.success(

                `${organization.organizationName} removed locally.`,

                {

                    description:

                        `Projects: ${result.deletedProjects} · `

                        + `Clusters: ${result.deletedClusters} · `

                        + `Connections: ${result.deletedConnections}`,

                },

            );


            setSelectedOrganization(null);


            // Invalid pages are automatically corrected
            // after RTK Query refreshes the list.

        } catch (error: unknown) {

            const message = getAtlasErrorMessage(

                error,

                "Unable to remove organization.",

            );

            setDeleteError(message);

            toast.error(message);

        } finally {

            setDeletingOrganizationId(null);

            operationRef.current = false;

        }

    };


    // ==============================================
    // RETURN
    // ==============================================

    return {

        // Data

        organizationsData,
        summary,

        // Query states

        isOrganizationsLoading,
        isOrganizationsFetching,
        isOrganizationsError,
        organizationsError,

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
        resourceStatus,
        syncStatus,
        hasFilters,

        handleAccountChange,
        handleResourceStatusChange,
        handleSyncStatusChange,
        handleResetFilters,

        // Delete dialog

        selectedOrganization,
        deleteError,

        handleOpenDeleteDialog,
        handleDeleteDialogOpenChange,
        handleDeleteOrganization,

        // Operations

        syncingOrganizationId,
        deletingOrganizationId,
        isSyncingAll,
        isOperationInProgress,

        handleSyncOrganization,
        handleSyncAllOrganizations,
        handleRefresh,
        handleViewOrganization,

        // Refetch

        refetchOrganizations,
        refetchSummary,

    };

}