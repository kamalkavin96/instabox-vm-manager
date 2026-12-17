import {
    useMemo,
    useState,
} from "react";

import { toast } from "sonner";

import AtlasConnectionsWorkspace
    from "./AtlasConnectionsWorkspace";

import AtlasDefaultConnectionCard
    from "./AtlasDefaultConnectionCard";

import AddAtlasConnectionDialog
    from "./AddAtlasConnectionDialog";

import EditAtlasConnectionDialog
    from "./EditAtlasConnectionDialog";

import DeleteAtlasConnectionDialog
    from "./DeleteAtlasConnectionDialog";

import SetDefaultConnectionDialog
    from "./SetDefaultConnectionDialog";

import AtlasConnectionTestDialog
    from "./AtlasConnectionTestDialog";

import {
    useAtlasConnectionManagement,
} from "../hooks/useAtlasConnectionManagement";

import {
    useGetAtlasConnectionsQuery,
} from "../api/atlasConnectionApi";

import type {
    AtlasConnectionResponse,
    AtlasConnectionTestResponse,
} from "../types/atlasConnection.types";

interface Props {
    clusterId: string;
    hasDiscoveredSrv: boolean;
}

type ActiveDialog =
    | { type: "ADD" }
    | {
        type: "EDIT";
        connection: AtlasConnectionResponse;
    }
    | {
        type: "DELETE";
        connection: AtlasConnectionResponse;
    }
    | {
        type: "SET_DEFAULT";
        connection: AtlasConnectionResponse;
    }
    | {
        type: "TEST";
        connection: AtlasConnectionResponse;
    }
    | {
        type: "TEST_DEFAULT";
        connection: AtlasConnectionResponse;
    }
    | null;

const EMPTY_CONNECTIONS: AtlasConnectionResponse[] = [];

function ConnectionsManagerContent({
    clusterId,
    hasDiscoveredSrv,
}: Props) {

    // ========================================================
    // STATE
    // ========================================================

    const management =
        useAtlasConnectionManagement(clusterId);

    const [dialog, setDialog] =
        useState<ActiveDialog>(null);

    // ========================================================
    // CONNECTION QUERY
    // ========================================================

    const connectionsQuery =
        useGetAtlasConnectionsQuery(
            clusterId,
            {
                refetchOnFocus: true,
                refetchOnReconnect: true,
            },
        );

    const connections =
        connectionsQuery.currentData
        ?? EMPTY_CONNECTIONS;

    const defaultConnection = useMemo(

        () => connections.find(
            connection => connection.defaultConnection,
        ) ?? null,

        [connections],

    );

    const actionsDisabled =
        management.isBusy
        || dialog !== null;

    // ========================================================
    // DIALOG HANDLERS
    // ========================================================

    const closeDialog = () => {

        setDialog(null);

    };

    const handleAdd = () => {

        if (!actionsDisabled) {

            setDialog({
                type: "ADD",
            });

        }
    };

    const handleEdit = (
        connection: AtlasConnectionResponse,
    ) => {

        if (!actionsDisabled) {

            setDialog({
                type: "EDIT",
                connection,
            });

        }
    };

    const handleDelete = (
        connection: AtlasConnectionResponse,
    ) => {

        if (!actionsDisabled) {

            setDialog({
                type: "DELETE",
                connection,
            });

        }
    };

    const handleSetDefault = (
        connection: AtlasConnectionResponse,
    ) => {

        if (
            !actionsDisabled
            && !connection.defaultConnection
        ) {

            setDialog({
                type: "SET_DEFAULT",
                connection,
            });

        }
    };

    const handleTest = (
        connection: AtlasConnectionResponse,
    ) => {

        if (
            !actionsDisabled
            && connection.connectionStatus !== "TESTING"
        ) {

            setDialog({
                type: "TEST",
                connection,
            });

        }
    };

    const handleTestDefault = () => {

        if (
            !actionsDisabled
            && defaultConnection
            && defaultConnection.connectionStatus !== "TESTING"
        ) {

            setDialog({
                type: "TEST_DEFAULT",
                connection: defaultConnection,
            });

        }
    };

    // ========================================================
    // TEST EXECUTION
    // ========================================================

    const executeTest =
        async (): Promise<AtlasConnectionTestResponse> => {

            if (dialog?.type === "TEST") {

                return management.handleTest(
                    dialog.connection.id,
                );

            }

            if (dialog?.type === "TEST_DEFAULT") {

                // Refresh before testing because the default
                // may have changed in another browser session.

                const latestConnections =
                    await connectionsQuery.refetch().unwrap();

                const latestDefault =
                    latestConnections.find(
                        connection => connection.defaultConnection,
                    );

                if (
                    !latestDefault
                    || latestDefault.id !== dialog.connection.id
                ) {

                    toast.warning(
                        "The default connection has changed. Close this dialog and try again.",
                    );

                    throw new Error(
                        "Default connection changed.",
                    );

                }

                const result =
                    await management.handleTestDefault(
                        latestDefault.id,
                    );

                // The backend resolves the current default.
                // Its returned connection ID is authoritative.

                if (
                    result.connectionId
                    !== latestDefault.id
                ) {

                    toast.warning(
                        "The default connection changed during the test. Review the returned connection name.",
                    );

                }

                return result;

            }

            throw new Error(
                "No connection selected for testing.",
            );
        };

    const testDialog =
        dialog?.type === "TEST"
        || dialog?.type === "TEST_DEFAULT"
            ? dialog
            : null;

    // ========================================================
    // RENDER
    // ========================================================

    return (
        <div className="min-w-0 space-y-6">

            {/* DEFAULT CONNECTION */}

            {!connectionsQuery.isError && (

                <AtlasDefaultConnectionCard
                    connection={defaultConnection}
                    totalConnections={connections.length}
                    isLoading={
                        connectionsQuery.isLoading
                        || (
                            connectionsQuery.isFetching
                            && !connectionsQuery.currentData
                        )
                    }
                    isTesting={
                        management.isTesting
                        && management.testingConnectionId
                            === defaultConnection?.id
                    }
                    disabled={actionsDisabled}
                    onAdd={handleAdd}
                    onTest={handleTestDefault}
                />

            )}

            {/* CONNECTIONS WORKSPACE */}

            <AtlasConnectionsWorkspace
                clusterId={clusterId}
                actionsDisabled={actionsDisabled}
                deletingConnectionId={
                    management.deletingConnectionId
                }
                testingConnectionId={
                    management.testingConnectionId
                }
                settingDefaultConnectionId={
                    management.settingDefaultConnectionId
                }
                onAdd={handleAdd}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onTest={handleTest}
                onSetDefault={handleSetDefault}
            />

            {/* ADD CONNECTION */}

            <AddAtlasConnectionDialog
                open={dialog?.type === "ADD"}
                hasDiscoveredSrv={hasDiscoveredSrv}
                onOpenChange={open => {

                    if (!open) {
                        closeDialog();
                    }

                }}
                onSubmit={management.handleCreate}
            />

            {/* EDIT CONNECTION */}

            <EditAtlasConnectionDialog
                connection={
                    dialog?.type === "EDIT"
                        ? dialog.connection
                        : null
                }
                hasDiscoveredSrv={hasDiscoveredSrv}
                onClose={closeDialog}
                onSubmit={management.handleUpdate}
            />

            {/* DELETE CONNECTION */}

            <DeleteAtlasConnectionDialog
                connection={
                    dialog?.type === "DELETE"
                        ? dialog.connection
                        : null
                }
                onClose={closeDialog}
                onConfirm={management.handleDelete}
            />

            {/* SET DEFAULT */}

            <SetDefaultConnectionDialog
                connection={
                    dialog?.type === "SET_DEFAULT"
                        ? dialog.connection
                        : null
                }
                currentDefault={defaultConnection}
                onClose={closeDialog}
                onConfirm={management.handleSetDefault}
            />

            {/* CONNECTION TEST */}

            {testDialog && (

                <AtlasConnectionTestDialog
                    key={
                        `${testDialog.type}:${testDialog.connection.id}`
                    }
                    open
                    connectionName={
                        testDialog.connection.connectionName
                    }
                    onClose={closeDialog}
                    onTest={executeTest}
                />

            )}

        </div>
    );
}

export default function AtlasConnectionsManager(
    props: Props,
) {

    return (
        <ConnectionsManagerContent
            key={props.clusterId}
            {...props}
        />
    );
}
