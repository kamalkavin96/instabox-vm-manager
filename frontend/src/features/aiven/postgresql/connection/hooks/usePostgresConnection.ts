import {
    useEffect,
    useRef,
    useState,
} from "react";

import { toast } from "sonner";

import {
    getAivenPostgresConnection,
    getAivenPostgresConnectionConfigurations,
    downloadAivenPostgresCaCertificate,
} from "../../services/aivenPostgresCommands";

import {
    getAivenErrorMessage,
} from "../../../utils/aivenError.utils";

import type {
    AivenPostgresConnection,
    AivenPostgresConnectionConfigurations,
} from "../../types/aivenPostgres.types";

type ConnectionOperation =
    | "details"
    | "configurations"
    | "certificate";

interface Props {
    serviceId: number;
    serviceName: string;
    credentialId: number | null;
    disabled?: boolean;
}

export function usePostgresConnection({
    serviceId,
    serviceName,
    credentialId,
    disabled = false,
}: Props) {

    const [connection, setConnection] =
        useState<AivenPostgresConnection | null>(null);

    const [configurations, setConfigurations] =
        useState<AivenPostgresConnectionConfigurations | null>(null);

    const [operation, setOperation] =
        useState<ConnectionOperation | null>(null);

    const [error, setError] =
        useState<string | null>(null);

    const activeRequest =
        useRef<AbortController | null>(null);

    const canFetch =
        credentialId !== null && !disabled;

    useEffect(() => {

        return () => {
            activeRequest.current?.abort();
            activeRequest.current = null;
        };

    }, []);

    async function execute<T>(
        nextOperation: ConnectionOperation,
        action: (signal: AbortSignal) => Promise<T>,
        onSuccess: (result: T) => void,
    ): Promise<boolean> {

        if (!canFetch || activeRequest.current) {
            return false;
        }

        const controller = new AbortController();

        activeRequest.current = controller;

        setOperation(nextOperation);
        setError(null);

        try {

            const result =
                await action(controller.signal);

            if (controller.signal.aborted) {
                return false;
            }

            onSuccess(result);

            return true;

        } catch (error) {

            if (controller.signal.aborted) {
                return false;
            }

            const message =
                getAivenErrorMessage(error);

            setError(message);

            toast.error(message);

            return false;

        } finally {

            if (activeRequest.current === controller) {

                activeRequest.current = null;

                setOperation(null);
            }
        }
    }

    async function loadConnection() {

        if (credentialId === null) return false;

        return execute(
            "details",

            (signal) =>
                getAivenPostgresConnection(
                    {
                        credentialId,
                        serviceId,
                    },
                    signal,
                ),

            (result) => {

                if (
                    result.serviceId !== serviceId ||
                    result.serviceName !== serviceName
                ) {
                    throw new Error(
                        "Connection identity mismatch",
                    );
                }

                if (result.passwordIncluded) {
                    throw new Error(
                        "Unexpected password in connection response",
                    );
                }

                setConnection(result);

                // Existing configurations may now be outdated.
                setConfigurations(null);

                toast.success(
                    "Connection information loaded",
                );
            },
        );
    }

    async function loadConfigurations() {

        if (credentialId === null) return false;

        return execute(
            "configurations",

            (signal) =>
                getAivenPostgresConnectionConfigurations(
                    {
                        credentialId,
                        serviceId,
                    },
                    signal,
                ),

            (result) => {

                if (
                    result.serviceId !== serviceId ||
                    result.serviceName !== serviceName
                ) {
                    throw new Error(
                        "Configuration identity mismatch",
                    );
                }

                setConfigurations(result);

                toast.success(
                    "Connection configurations generated",
                );
            },
        );
    }

    async function downloadCertificate() {

        if (credentialId === null) return false;

        return execute(
            "certificate",

            (signal) =>
                downloadAivenPostgresCaCertificate(
                    {
                        credentialId,
                        serviceId,
                    },
                    signal,
                ),

            (blob) => {

                if (blob.size === 0) {
                    throw new Error(
                        "Empty certificate response",
                    );
                }

                const url = URL.createObjectURL(blob);

                const anchor =
                    document.createElement("a");

                anchor.href = url;
                anchor.download = "ca.pem";

                try {

                    document.body.appendChild(anchor);

                    anchor.click();

                } finally {

                    anchor.remove();

                    window.setTimeout(() => {
                        URL.revokeObjectURL(url);
                    }, 1000);
                }

                toast.success(
                    "CA certificate download initiated",
                );
            },
        );
    }

    function clear() {

        activeRequest.current?.abort();

        activeRequest.current = null;

        setConnection(null);
        setConfigurations(null);
        setOperation(null);
        setError(null);
    }

    return {
        connection,
        configurations,
        operation,
        error,
        canFetch,
        isBusy: operation !== null,
        loadConnection,
        loadConfigurations,
        downloadCertificate,
        clear,
    };
}