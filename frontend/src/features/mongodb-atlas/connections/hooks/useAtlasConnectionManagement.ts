import {
    useRef,
    useState,
} from "react";

import { toast } from "sonner";

import {
    useCreateAtlasConnectionMutation,
    useUpdateAtlasConnectionMutation,
    useDeleteAtlasConnectionMutation,
    useSetDefaultAtlasConnectionMutation,
    useTestAtlasConnectionMutation,
    useTestDefaultAtlasConnectionMutation,
} from "../api/atlasConnectionApi";

import type {
    AtlasConnectionCreateRequest,
    AtlasConnectionUpdateRequest,
    AtlasConnectionTestResponse,
} from "../types/atlasConnection.types";

type Operation =
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "SET_DEFAULT"
    | "TEST"
    | "TEST_DEFAULT";

interface ActiveOperation {
    type: Operation;
    connectionId: string | null;
}

export function useAtlasConnectionManagement(
    clusterId: string,
) {

    const operationRef =
        useRef<ActiveOperation | null>(null);

    const [operation, setOperation] =
        useState<ActiveOperation | null>(null);

    // ========================================================
    // MUTATIONS
    // ========================================================

    const [createConnection, createState] =
        useCreateAtlasConnectionMutation();

    const [updateConnection, updateState] =
        useUpdateAtlasConnectionMutation();

    const [deleteConnection, deleteState] =
        useDeleteAtlasConnectionMutation();

    const [setDefaultConnection, defaultState] =
        useSetDefaultAtlasConnectionMutation();

    const [testConnection, testState] =
        useTestAtlasConnectionMutation();

    const [testDefaultConnection, testDefaultState] =
        useTestDefaultAtlasConnectionMutation();

    // ========================================================
    // OPERATION GUARD
    // ========================================================

    const begin = (
        type: Operation,
        connectionId: string | null = null,
    ) => {

        if (operationRef.current) {

            throw new Error(
                "Another connection operation is in progress.",
            );

        }

        const next: ActiveOperation = {
            type,
            connectionId,
        };

        operationRef.current = next;

        setOperation(next);
    };

    const finish = () => {

        operationRef.current = null;

        setOperation(null);
    };

    // ========================================================
    // CREATE
    // ========================================================

    const handleCreate = async (
        request: AtlasConnectionCreateRequest,
    ) => {

        begin("CREATE");

        try {

            await createConnection({
                clusterId,
                request,
            }).unwrap();

            toast.success("Connection created.");

        } finally {

            createState.reset();

            finish();

        }
    };

    // ========================================================
    // UPDATE
    // ========================================================

    const handleUpdate = async (
        connectionId: string,
        request: AtlasConnectionUpdateRequest,
    ) => {

        begin("UPDATE", connectionId);

        try {

            await updateConnection({
                connectionId,
                request,
            }).unwrap();

            toast.success("Connection updated.");

        } finally {

            updateState.reset();

            finish();

        }
    };

    // ========================================================
    // DELETE
    // ========================================================

    const handleDelete = async (
        connectionId: string,
    ) => {

        begin("DELETE", connectionId);

        try {

            const result = await deleteConnection(
                connectionId,
            ).unwrap();

            if (
                result
                && typeof result === "object"
                && "success" in result
                && result.success === false
            ) {

                throw new Error(
                    "Connection deletion failed.",
                );

            }

            toast.success("Connection deleted.");

        } finally {

            deleteState.reset();

            finish();

        }
    };

    // ========================================================
    // SET DEFAULT
    // ========================================================

    const handleSetDefault = async (
        connectionId: string,
    ) => {

        begin("SET_DEFAULT", connectionId);

        try {

            const result = await setDefaultConnection(
                connectionId,
            ).unwrap();

            if (
                result
                && typeof result === "object"
                && "success" in result
                && result.success === false
            ) {

                throw new Error(
                    "Default connection update failed.",
                );

            }

            toast.success(
                "Default connection updated.",
            );

        } finally {

            defaultState.reset();

            finish();

        }
    };

    // ========================================================
    // TEST INDIVIDUAL CONNECTION
    // ========================================================

    const handleTest = async (
        connectionId: string,
    ): Promise<AtlasConnectionTestResponse> => {

        begin("TEST", connectionId);

        try {

            return await testConnection(
                connectionId,
            ).unwrap();

        } finally {

            testState.reset();

            finish();

        }
    };

    // ========================================================
    // TEST DEFAULT CONNECTION
    // ========================================================

    const handleTestDefault = async (
        expectedDefaultId: string,
    ): Promise<AtlasConnectionTestResponse> => {

        begin(
            "TEST_DEFAULT",
            expectedDefaultId,
        );

        try {

            return await testDefaultConnection(
                clusterId,
            ).unwrap();

        } finally {

            testDefaultState.reset();

            finish();

        }
    };

    // ========================================================
    // PUBLIC STATE
    // ========================================================

    const isTesting =
        operation?.type === "TEST"
        || operation?.type === "TEST_DEFAULT";

    return {

        operation,

        isBusy: operation !== null,

        isTesting,

        isTestingDefault:
            operation?.type === "TEST_DEFAULT",

        testingConnectionId:
            isTesting
                ? operation?.connectionId ?? null
                : null,

        deletingConnectionId:
            operation?.type === "DELETE"
                ? operation.connectionId
                : null,

        settingDefaultConnectionId:
            operation?.type === "SET_DEFAULT"
                ? operation.connectionId
                : null,

        handleCreate,
        handleUpdate,
        handleDelete,
        handleSetDefault,
        handleTest,
        handleTestDefault,

    };
}
