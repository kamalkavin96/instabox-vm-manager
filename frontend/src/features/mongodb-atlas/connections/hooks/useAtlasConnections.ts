import {
    useMemo,
    useState,
} from "react";

import { toast } from "sonner";

import {
    useGetAtlasConnectionsQuery,
} from "../api/atlasConnectionApi";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

import type {
    AtlasConnectionResponse,
} from "../types/atlasConnection.types";

import type {
    AtlasConnectionTypeFilter,
    AtlasConnectionAuthFilter,
    AtlasConnectionStatusFilter,
    AtlasConnectionDefaultFilter,
} from "../components/AtlasConnectionsToolbar";

import type {
    AtlasConnectionsStatistics,
} from "../components/AtlasConnectionsStats";

const EMPTY_CONNECTIONS: AtlasConnectionResponse[] = [];

const FAILED_STATUSES = new Set([
    "AUTHENTICATION_FAILED",
    "CONNECTION_TIMEOUT",
    "NETWORK_ERROR",
    "FAILED",
]);

export function useAtlasConnections(
    clusterId: string,
) {

    // ========================================================
    // QUERY
    // ========================================================

    const connectionsQuery = useGetAtlasConnectionsQuery(
        clusterId,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const connections =
        connectionsQuery.currentData ?? EMPTY_CONNECTIONS;

    // ========================================================
    // FILTER STATE
    // ========================================================

    const [search, setSearch] = useState("");

    const [connectionType, setConnectionType] =
        useState<AtlasConnectionTypeFilter>("ALL");

    const [authType, setAuthType] =
        useState<AtlasConnectionAuthFilter>("ALL");

    const [status, setStatus] =
        useState<AtlasConnectionStatusFilter>("ALL");

    const [defaultFilter, setDefaultFilter] =
        useState<AtlasConnectionDefaultFilter>("ALL");

    const [requestedPage, setRequestedPage] =
        useState<number>(0);

    const [pageSize, setPageSize] =
        useState<number>(10);

    // ========================================================
    // STATISTICS
    // ========================================================

    const statistics = useMemo<AtlasConnectionsStatistics>(
        () => {

            const result: AtlasConnectionsStatistics = {
                total: connections.length,
                defaultConnections: 0,
                connected: 0,
                failed: 0,
                notTested: 0,
                testing: 0,
            };

            for (const connection of connections) {

                if (connection.defaultConnection) {
                    result.defaultConnections++;
                }

                switch (connection.connectionStatus) {

                    case "CONNECTED":
                        result.connected++;
                        break;

                    case "NOT_TESTED":
                        result.notTested++;
                        break;

                    case "TESTING":
                        result.testing++;
                        break;

                    default:

                        if (
                            FAILED_STATUSES.has(
                                connection.connectionStatus,
                            )
                        ) {
                            result.failed++;
                        }
                }
            }

            return result;

        },
        [connections],
    );

    // ========================================================
    // FILTER AND SORT
    // ========================================================

    const filteredConnections = useMemo(() => {

        const normalizedSearch =
            search.trim().toLowerCase();

        return connections
            .filter(connection => {

                if (
                    connectionType !== "ALL"
                    && connection.connectionType !== connectionType
                ) {
                    return false;
                }

                if (
                    authType !== "ALL"
                    && connection.authType !== authType
                ) {
                    return false;
                }

                if (
                    status !== "ALL"
                    && connection.connectionStatus !== status
                ) {
                    return false;
                }

                if (
                    defaultFilter === "DEFAULT"
                    && !connection.defaultConnection
                ) {
                    return false;
                }

                if (
                    defaultFilter === "NON_DEFAULT"
                    && connection.defaultConnection
                ) {
                    return false;
                }

                if (!normalizedSearch) {
                    return true;
                }

                const searchableValues = [
                    connection.connectionName,
                    connection.description,
                    connection.databaseName,
                    connection.host,
                    connection.connectionType,
                    connection.authType,
                ];

                return searchableValues.some(value =>
                    String(value ?? "")
                        .toLowerCase()
                        .includes(normalizedSearch),
                );

            })
            .sort((first, second) => {

                const defaultOrder =
                    Number(second.defaultConnection)
                    - Number(first.defaultConnection);

                if (defaultOrder !== 0) {
                    return defaultOrder;
                }

                return first.connectionName.localeCompare(
                    second.connectionName,
                );

            });

    }, [
        connections,
        search,
        connectionType,
        authType,
        status,
        defaultFilter,
    ]);

    // ========================================================
    // PAGINATION
    // ========================================================

    const totalElements = filteredConnections.length;

    const totalPages = Math.ceil(
        totalElements / pageSize,
    );

    const page = Math.min(
        requestedPage,
        Math.max(0, totalPages - 1),
    );

    const paginatedConnections = useMemo(
        () => filteredConnections.slice(
            page * pageSize,
            (page + 1) * pageSize,
        ),
        [filteredConnections, page, pageSize],
    );

    const hasFilters =
        search.trim().length > 0
        || connectionType !== "ALL"
        || authType !== "ALL"
        || status !== "ALL"
        || defaultFilter !== "ALL";

    // ========================================================
    // FILTER HANDLERS
    // ========================================================

    const handleSearchChange = (value: string) => {

        setSearch(value);
        setRequestedPage(0);

    };

    const handleConnectionTypeChange = (
        value: AtlasConnectionTypeFilter,
    ) => {

        setConnectionType(value);
        setRequestedPage(0);

    };

    const handleAuthTypeChange = (
        value: AtlasConnectionAuthFilter,
    ) => {

        setAuthType(value);
        setRequestedPage(0);

    };

    const handleStatusChange = (
        value: AtlasConnectionStatusFilter,
    ) => {

        setStatus(value);
        setRequestedPage(0);

    };

    const handleDefaultFilterChange = (
        value: AtlasConnectionDefaultFilter,
    ) => {

        setDefaultFilter(value);
        setRequestedPage(0);

    };

    const handleResetFilters = () => {

        setSearch("");
        setConnectionType("ALL");
        setAuthType("ALL");
        setStatus("ALL");
        setDefaultFilter("ALL");
        setRequestedPage(0);

    };

    const handlePageChange = (value: number) => {

        setRequestedPage(
            Math.max(
                0,
                Math.min(value, totalPages - 1),
            ),
        );

    };

    const handlePageSizeChange = (value: number) => {

        if (![10, 20, 50, 100].includes(value)) {
            return;
        }

        setPageSize(value);
        setRequestedPage(0);

    };

    // ========================================================
    // REFRESH
    // ========================================================

    const handleRefresh = async () => {

        try {

            await connectionsQuery.refetch().unwrap();

            toast.success("Connections refreshed.");

        } catch (error: unknown) {

            toast.error(
                getAtlasErrorMessage(
                    error,
                    "Unable to refresh connections.",
                ),
            );

        }
    };

    return {

        connectionsQuery,
        connections,
        statistics,

        filteredConnections,
        paginatedConnections,

        search,
        connectionType,
        authType,
        status,
        defaultFilter,

        page,
        pageSize,
        totalElements,
        totalPages,

        hasFilters,

        isLoading:
            connectionsQuery.isLoading
            || (
                connectionsQuery.isFetching
                && !connectionsQuery.currentData
            ),

        isFetching: connectionsQuery.isFetching,

        handleSearchChange,
        handleConnectionTypeChange,
        handleAuthTypeChange,
        handleStatusChange,
        handleDefaultFilterChange,
        handleResetFilters,
        handlePageChange,
        handlePageSizeChange,
        handleRefresh,

    };
}
