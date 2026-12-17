import {
    Database,
    RefreshCw,
    Loader2,
    Plus,
    Info,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasErrorState from "../../common/components/AtlasErrorState";

import AtlasConnectionsStats from "./AtlasConnectionsStats";
import AtlasConnectionsToolbar from "./AtlasConnectionsToolbar";
import AtlasConnectionsTable from "./AtlasConnectionsTable";

import {
    useAtlasConnections,
} from "../hooks/useAtlasConnections";

import type {
    AtlasConnectionResponse,
} from "../types/atlasConnection.types";

export interface AtlasConnectionsWorkspaceProps {
    clusterId: string;
    showStats?: boolean;
    actionsDisabled?: boolean;
    testingConnectionId?: string | null;
    deletingConnectionId?: string | null;
    settingDefaultConnectionId?: string | null;
    onAdd?: () => void;
    onEdit?: (connection: AtlasConnectionResponse) => void;
    onDelete?: (connection: AtlasConnectionResponse) => void;
    onTest?: (connection: AtlasConnectionResponse) => void;
    onSetDefault?: (
        connection: AtlasConnectionResponse
    ) => void;
}

function ConnectionsWorkspaceContent({
    clusterId,
    showStats = true,
    actionsDisabled = false,
    testingConnectionId = null,
    deletingConnectionId = null,
    settingDefaultConnectionId = null,
    onAdd,
    onEdit,
    onDelete,
    onTest,
    onSetDefault,
}: AtlasConnectionsWorkspaceProps) {

    const state = useAtlasConnections(clusterId);

    return (
        <div className="min-w-0 space-y-5">

            {/* HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-4">

                <div className="space-y-1">

                    <h2 className="flex items-center gap-2 text-lg font-semibold">

                        <Database className="size-5 text-muted-foreground" />

                        Saved Connections

                    </h2>

                    <p className="text-sm text-muted-foreground">

                        Manage database connection profiles for this cluster.

                    </p>

                </div>

                <div className="flex flex-wrap items-center gap-2">

                    <Button
                        variant="outline"
                        disabled={state.isFetching}
                        onClick={() => void state.handleRefresh()}
                    >

                        {state.isFetching ? (

                            <Loader2 className="mr-2 size-4 animate-spin" />

                        ) : (

                            <RefreshCw className="mr-2 size-4" />

                        )}

                        Refresh

                    </Button>

                    <Button
                        disabled={!onAdd || actionsDisabled}
                        onClick={() => onAdd?.()}
                        title={
                            !onAdd
                                ? "Available in Step 11F"
                                : "Add database connection"
                        }
                    >

                        <Plus className="mr-2 size-4" />

                        Add Connection

                    </Button>

                </div>

            </div>

            {/* QUERY ERROR */}

            {state.connectionsQuery.isError ? (

                <AtlasErrorState
                    title="Unable to load database connections"
                    error={state.connectionsQuery.error}
                    isRetrying={state.isFetching}
                    onRetry={() => void state.handleRefresh()}
                />

            ) : (

                <>

                    {/* STATUS EXPLANATION */}

                    <Alert>

                        <Info className="size-4" />

                        <AlertDescription>

                            Connection status represents the last recorded
                            connection test result, not continuous
                            database availability.

                            {!onAdd && (

                                <span className="mt-1 block">

                                    Add, edit and delete operations will
                                    be enabled in Step 11F.

                                </span>

                            )}

                        </AlertDescription>

                    </Alert>

                    {/* STATISTICS */}

                    {showStats && (

                        <AtlasConnectionsStats
                            statistics={state.statistics}
                            isLoading={state.isLoading}
                        />

                    )}

                    {/* TABLE WORKSPACE */}

                    <Card>

                        <CardContent className="space-y-5 pt-6">

                            <AtlasConnectionsToolbar
                                search={state.search}
                                connectionType={state.connectionType}
                                authType={state.authType}
                                status={state.status}
                                defaultFilter={state.defaultFilter}
                                onSearchChange={state.handleSearchChange}
                                onConnectionTypeChange={
                                    state.handleConnectionTypeChange
                                }
                                onAuthTypeChange={
                                    state.handleAuthTypeChange
                                }
                                onStatusChange={state.handleStatusChange}
                                onDefaultFilterChange={
                                    state.handleDefaultFilterChange
                                }
                                onReset={state.handleResetFilters}
                            />

                            <AtlasConnectionsTable
                                connections={state.paginatedConnections}
                                page={state.page}
                                pageSize={state.pageSize}
                                totalElements={state.totalElements}
                                totalPages={state.totalPages}
                                isLoading={state.isLoading}
                                isFetching={state.isFetching}
                                hasFilters={state.hasFilters}
                                actionsDisabled={actionsDisabled}
                                testingConnectionId={testingConnectionId}
                                deletingConnectionId={deletingConnectionId}
                                settingDefaultConnectionId={
                                    settingDefaultConnectionId
                                }
                                onPageChange={state.handlePageChange}
                                onPageSizeChange={state.handlePageSizeChange}
                                onResetFilters={state.handleResetFilters}
                                {...(onAdd ? { onAdd } : {})}
                                {...(onEdit ? { onEdit } : {})}
                                {...(onDelete ? { onDelete } : {})}
                                {...(onTest ? { onTest } : {})}
                                {...(onSetDefault
                                    ? { onSetDefault }
                                    : {})}
                            />

                        </CardContent>

                    </Card>

                </>

            )}

        </div>
    );
}

export default function AtlasConnectionsWorkspace(
    props: AtlasConnectionsWorkspaceProps,
) {

    return (
        <ConnectionsWorkspaceContent
            key={props.clusterId}
            {...props}
        />
    );
}
