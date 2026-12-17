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

    useGetAtlasAccountsQuery,

    useGetAtlasAccountsSummaryQuery,

    useSyncAtlasAccountMutation,

    useSyncAllAtlasAccountsMutation,

    useDeleteAtlasAccountMutation,

} from "../api/atlasAccountApi";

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

    AtlasAccountResponse,

    AtlasAccountListParams,

} from "../types/atlasAccount.types";

import type {

    AtlasAuthTypeFilter,

    AtlasAccountStatusFilter,

    AtlasSyncStatusFilter,

    AtlasEnabledFilter,

} from "../components/AtlasAccountsToolbar";


// ==================================================
// SEARCH DEBOUNCE
// ==================================================

const SEARCH_DEBOUNCE_MS = 400;


// ==================================================
// PAGE HOOK
// ==================================================

export function useAtlasAccountsPage() {

    const navigate = useNavigate();


    // ==============================================
    // PAGINATION
    // ==============================================

    const [page, setPage] = useState(
        ATLAS_DEFAULT_PAGE,
    );

    const [pageSize, setPageSize] = useState(
        ATLAS_DEFAULT_PAGE_SIZE,
    );


    // ==============================================
    // SEARCH
    // ==============================================

    const [search, setSearch] = useState("");

    const [debouncedSearch, setDebouncedSearch] =
        useState("");


    useEffect(() => {

        const timeout = setTimeout(() => {

            setDebouncedSearch(search.trim());

            setPage(ATLAS_DEFAULT_PAGE);

        }, SEARCH_DEBOUNCE_MS);

        return () => clearTimeout(timeout);

    }, [search]);


    // ==============================================
    // FILTERS
    // ==============================================

    const [authType, setAuthType] =
        useState<AtlasAuthTypeFilter>("ALL");

    const [status, setStatus] =
        useState<AtlasAccountStatusFilter>("ALL");

    const [syncStatus, setSyncStatus] =
        useState<AtlasSyncStatusFilter>("ALL");

    const [enabled, setEnabled] =
        useState<AtlasEnabledFilter>("ALL");


    const hasFilters =

        Boolean(search.trim())

        || authType !== "ALL"

        || status !== "ALL"

        || syncStatus !== "ALL"

        || enabled !== "ALL";


    // ==============================================
    // DIALOGS
    // ==============================================

    const [addDialogOpen, setAddDialogOpen] =
        useState(false);

    const [selectedAccount, setSelectedAccount] =
        useState<AtlasAccountResponse | null>(null);

    const [deleteError, setDeleteError] =
        useState<string | null>(null);


    // ==============================================
    // OPERATION STATE
    // ==============================================

    const [syncingAccountId, setSyncingAccountId] =
        useState<string | null>(null);

    const [deletingAccountId, setDeletingAccountId] =
        useState<string | null>(null);

    const operationRef = useRef(false);


    // ==============================================
    // QUERY PARAMETERS
    // ==============================================

    const queryParams = useMemo<AtlasAccountListParams>(

        () => ({

            page,

            size: pageSize,

            search: debouncedSearch || undefined,

            sortBy: ATLAS_DEFAULT_SORT_BY,

            sortDirection: ATLAS_DEFAULT_SORT_DIRECTION,

            authType:

                authType === "ALL"

                    ? undefined

                    : authType,

            status:

                status === "ALL"

                    ? undefined

                    : status,

            syncStatus:

                syncStatus === "ALL"

                    ? undefined

                    : syncStatus,

            enabled:

                enabled === "ALL"

                    ? undefined

                    : enabled === "ENABLED",

        }),

        [

            page,

            pageSize,

            debouncedSearch,

            authType,

            status,

            syncStatus,

            enabled,

        ],

    );


    // ==============================================
    // ACCOUNT LIST QUERY
    // ==============================================

    const {

        currentData: accountsData,

        isLoading: isAccountsLoading,

        isFetching: isAccountsFetching,

        isError: isAccountsError,

        error: accountsError,

        refetch: refetchAccounts,

    } = useGetAtlasAccountsQuery(

        queryParams,

        {

            refetchOnFocus: true,

            refetchOnReconnect: true,

        },

    );


    // ==============================================
    // ACCOUNT SUMMARY QUERY
    // ==============================================

    const {

        data: summary,

        isLoading: isSummaryLoading,

        isFetching: isSummaryFetching,

        isError: isSummaryError,

        error: summaryError,

        refetch: refetchSummary,

    } = useGetAtlasAccountsSummaryQuery(

        undefined,

        {

            refetchOnFocus: true,

            refetchOnReconnect: true,

        },

    );


    // ==============================================
    // MUTATIONS
    // ==============================================

    const [syncAccount] =
        useSyncAtlasAccountMutation();


    const [

        syncAllAccounts,

        {
            isLoading: isSyncingAll,
        },

    ] = useSyncAllAtlasAccountsMutation();


    const [deleteAccount] =
        useDeleteAtlasAccountMutation();


    // ==============================================
    // DERIVED STATE
    // ==============================================

    const isRefreshing =

        isAccountsFetching

        || isSummaryFetching;


    const isOperationInProgress =

        isSyncingAll

        || Boolean(syncingAccountId)

        || Boolean(deletingAccountId);


    const isSearching =

        search.trim() !== debouncedSearch;


    // ==============================================
    // CORRECT INVALID PAGE
    // ==============================================

    useEffect(() => {

        if (!accountsData || isAccountsFetching) {

            return;

        }

        const lastPage = Math.max(

            0,

            accountsData.totalPages - 1,

        );

        if (page > lastPage) {

            setPage(lastPage);

        }

    }, [

        accountsData,

        isAccountsFetching,

        page,

    ]);


    // ==============================================
    // FILTER HANDLERS
    // ==============================================

    const handleAuthTypeChange = (

        value: AtlasAuthTypeFilter,

    ) => {

        setAuthType(value);

        setPage(ATLAS_DEFAULT_PAGE);

    };


    const handleStatusChange = (

        value: AtlasAccountStatusFilter,

    ) => {

        setStatus(value);

        setPage(ATLAS_DEFAULT_PAGE);

    };


    const handleSyncStatusChange = (

        value: AtlasSyncStatusFilter,

    ) => {

        setSyncStatus(value);

        setPage(ATLAS_DEFAULT_PAGE);

    };


    const handleEnabledChange = (

        value: AtlasEnabledFilter,

    ) => {

        setEnabled(value);

        setPage(ATLAS_DEFAULT_PAGE);

    };


    const handleResetFilters = () => {

        setSearch("");

        setDebouncedSearch("");

        setAuthType("ALL");

        setStatus("ALL");

        setSyncStatus("ALL");

        setEnabled("ALL");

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

            refetchAccounts().unwrap(),

            refetchSummary().unwrap(),

        ]);

        const failed = results.filter(

            result => result.status === "rejected",

        ).length;

        if (failed === 0) {

            toast.success("Atlas accounts refreshed.");

        } else if (failed === results.length) {

            toast.error("Unable to refresh Atlas accounts.");

        } else {

            toast.warning("Some account data could not be refreshed.");

        }

    };


    // ==============================================
    // VIEW ACCOUNT
    // ==============================================

    const handleViewAccount = (

        account: AtlasAccountResponse,

    ) => {

        navigate(

            ATLAS_ROUTES.ACCOUNT_DETAILS(account.id),

        );

    };


    // ==============================================
    // SYNC INDIVIDUAL ACCOUNT
    // ==============================================

    const handleSyncAccount = async (

        account: AtlasAccountResponse,

    ) => {

        if (

            operationRef.current

            || !account.enabled

            || account.syncStatus === "SYNCING"

        ) {

            return;

        }

        operationRef.current = true;

        setSyncingAccountId(account.id);

        const toastId = toast.loading(

            `Synchronizing ${account.accountName}...`,

        );


        try {

            const result = await syncAccount(

                account.id,

            ).unwrap();


            const created =

                result.organizations.created

                + result.projects.created

                + result.clusters.created;


            const updated =

                result.organizations.updated

                + result.projects.updated

                + result.clusters.updated;


            const failed =

                result.organizations.failed

                + result.projects.failed

                + result.clusters.failed;


            const description =

                `Created: ${created} · Updated: ${updated} · Resource failures: ${failed}`;


            if (result.syncStatus === "SUCCESS") {

                toast.success(

                    `${account.accountName} synchronized.`,

                    {
                        id: toastId,
                        description,
                    },

                );

            } else if (

                result.syncStatus === "PARTIAL_SUCCESS"

            ) {

                toast.warning(

                    `${account.accountName} partially synchronized.`,

                    {
                        id: toastId,
                        description,
                    },

                );

            } else if (

                result.syncStatus === "FAILED"

            ) {

                toast.error(

                    `${account.accountName} synchronization failed.`,

                    {

                        id: toastId,

                        description: result.error || description,

                    },

                );

            } else {

                toast.info(

                    `${account.accountName}: ${result.syncStatus}`,

                    {
                        id: toastId,
                        description,
                    },

                );

            }

        } catch (error: unknown) {

            toast.error(

                getAtlasErrorMessage(

                    error,

                    "Unable to synchronize Atlas account.",

                ),

                {
                    id: toastId,
                },

            );

        } finally {

            setSyncingAccountId(null);

            operationRef.current = false;

        }

    };


    // ==============================================
    // SYNC ALL ACCOUNTS
    // ==============================================

    const handleSyncAllAccounts = async () => {

        if (operationRef.current) {

            return;

        }

        operationRef.current = true;

        const toastId = toast.loading(

            "Synchronizing all Atlas accounts...",

        );


        try {

            const results = await syncAllAccounts()

                .unwrap();


            const successful = results.filter(

                result => result.syncStatus === "SUCCESS",

            ).length;


            const partial = results.filter(

                result => result.syncStatus === "PARTIAL_SUCCESS",

            ).length;


            const failed = results.filter(

                result => result.syncStatus === "FAILED",

            ).length;


            const other =

                results.length

                - successful

                - partial

                - failed;


            const description =

                `Successful: ${successful} · Partial: ${partial} · Failed: ${failed} · Other: ${other}`;


            if (results.length === 0) {

                toast.info(

                    "No account synchronization results returned.",

                    {
                        id: toastId,
                    },

                );

            } else if (successful === results.length) {

                toast.success(

                    "All returned accounts synchronized.",

                    {
                        id: toastId,
                        description,
                    },

                );

            } else if (failed === results.length) {

                toast.error(

                    "Account synchronization failed.",

                    {
                        id: toastId,
                        description,
                    },

                );

            } else {

                toast.warning(

                    "Synchronization completed with warnings.",

                    {
                        id: toastId,
                        description,
                    },

                );

            }

        } catch (error: unknown) {

            toast.error(

                getAtlasErrorMessage(

                    error,

                    "Unable to synchronize Atlas accounts.",

                ),

                {
                    id: toastId,
                },

            );

        } finally {

            operationRef.current = false;

        }

    };


    // ==============================================
    // OPEN DELETE DIALOG
    // ==============================================

    const handleOpenDeleteDialog = (

        account: AtlasAccountResponse,

    ) => {

        if (

            operationRef.current

            || account.syncStatus === "SYNCING"

        ) {

            return;

        }

        setDeleteError(null);

        setSelectedAccount(account);

    };


    // ==============================================
    // CLOSE DELETE DIALOG
    // ==============================================

    const handleDeleteDialogOpenChange = (

        open: boolean,

    ) => {

        if (deletingAccountId) {

            return;

        }

        if (!open) {

            setSelectedAccount(null);

            setDeleteError(null);

        }

    };


    // ==============================================
    // DELETE ACCOUNT
    // ==============================================

    const handleDeleteAccount = async () => {

        if (

            !selectedAccount

            || operationRef.current

        ) {

            return;

        }


        const account = selectedAccount;

        operationRef.current = true;

        setDeletingAccountId(account.id);

        setDeleteError(null);


        try {

            const result = await deleteAccount(

                account.id,

            ).unwrap();


            if (!result.success) {

                setDeleteError(

                    result.message

                    || "Unable to remove Atlas account.",

                );

                return;

            }


            toast.success(

                `${account.accountName} removed locally.`,

                {

                    description:

                        `Organizations: ${result.deletedOrganizations} · `

                        + `Projects: ${result.deletedProjects} · `

                        + `Clusters: ${result.deletedClusters} · `

                        + `Connections: ${result.deletedConnections}`,

                },

            );


            setSelectedAccount(null);


            // Return to the previous page when the

            // last record on the current page is removed.

            if (

                accountsData?.content.length === 1

                && page > 0

            ) {

                setPage(previous => previous - 1);

            }

        } catch (error: unknown) {

            const message = getAtlasErrorMessage(

                error,

                "Unable to remove Atlas account.",

            );

            setDeleteError(message);

            toast.error(message);

        } finally {

            setDeletingAccountId(null);

            operationRef.current = false;

        }

    };


    // ==============================================
    // RETURN
    // ==============================================

    return {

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


        // Add dialog

        addDialogOpen,

        setAddDialogOpen,


        // Delete dialog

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


        // Individual refetch

        refetchAccounts,

        refetchSummary,

    };

}