import {

    useCallback,

    useEffect,

    useRef,

    useState,

} from "react";


import { toast } from "sonner";


import {

    getPostgresConfiguration,

    syncPostgresConfiguration,

    syncPostgresConfigurationSchema,

    validatePostgresConfiguration,

    updatePostgresConfiguration,

    getConfigurationErrorMessage,

    PostgresConfigurationError,

} from "../postgresConfiguration.api";


import type {

    PostgresConfiguration,

    PostgresSettingChanges,

} from "../postgresConfiguration.utils";


type ConfigurationOperation =

    | "loading"

    | "syncing"

    | "schema"

    | "validating"

    | "updating";


interface UsePostgresConfigurationProps {

    serviceId: number;

    credentialId: number | null;

    serviceName: string;

    disabled?: boolean;

}


export function usePostgresConfiguration({

    serviceId,

    credentialId,

    serviceName,

    disabled = false,

}: UsePostgresConfigurationProps) {

    const [configuration, setConfiguration] =
        useState<PostgresConfiguration | null>(null);

    const [operation, setOperation] =
        useState<ConfigurationOperation | null>("loading");

    const [error, setError] =
        useState<string | null>(null);

    const [notSynchronized, setNotSynchronized] =
        useState(false);


    const busyRef = useRef(false);

    const mounted = useRef(false);


    const canManage =
        credentialId !== null && !disabled;


    const refresh = useCallback(

        async (signal?: AbortSignal) => {

            if (busyRef.current) return;


            busyRef.current = true;

            setOperation("loading");

            setError(null);

            setNotSynchronized(false);


            try {

                const result =
                    await getPostgresConfiguration(
                        serviceId,
                        signal,
                    );


                if (mounted.current && !signal?.aborted) {

                    setConfiguration(result);

                }

            } catch (error) {

                if (
                    !mounted.current ||
                    signal?.aborted
                ) return;


                if (
                    error instanceof PostgresConfigurationError &&
                    error.status === 404
                ) {

                    setConfiguration(null);

                    setNotSynchronized(true);

                } else {

                    setError(
                        getConfigurationErrorMessage(error),
                    );

                }

            } finally {

                busyRef.current = false;


                if (mounted.current && !signal?.aborted) {

                    setOperation(null);

                }

            }

        },

        [serviceId],

    );


    useEffect(() => {

        mounted.current = true;

        void refresh();


        return () => {

            mounted.current = false;

        };

    }, [refresh]);


    async function synchronize(
        schemaOnly = false,
    ) {

        if (
            credentialId === null ||
            !canManage ||
            busyRef.current
        ) return;


        busyRef.current = true;

        setOperation(
            schemaOnly ? "schema" : "syncing",
        );

        setError(null);


        try {

            const scope = {

                credentialId,

                serviceId,

            };


            const result = schemaOnly

                ? await syncPostgresConfigurationSchema(scope)

                : await syncPostgresConfiguration(scope);


            if (!mounted.current) return;


            setConfiguration(result);

            setNotSynchronized(false);


            toast.success(

                schemaOnly

                    ? "Configuration schema synchronized"

                    : "Configuration synchronized",

            );

        } catch (error) {

            if (!mounted.current) return;


            const message =
                getConfigurationErrorMessage(error);

            setError(message);

            toast.error(message);

        } finally {

            busyRef.current = false;

            if (mounted.current) setOperation(null);

        }
    }


    async function validate(
        changes: PostgresSettingChanges,
    ): Promise<boolean> {

        if (
            credentialId === null ||
            !canManage ||
            busyRef.current ||
            Object.keys(changes).length === 0
        ) return false;


        busyRef.current = true;

        setOperation("validating");


        try {

            await validatePostgresConfiguration(

                {
                    credentialId,
                    serviceId,
                },

                changes,

            );


            return true;

        } catch (error) {

            if (mounted.current) {

                toast.error(
                    getConfigurationErrorMessage(error),
                );

            }

            return false;

        } finally {

            busyRef.current = false;

            if (mounted.current) setOperation(null);

        }
    }


    async function update(

        changes: PostgresSettingChanges,

        confirmation: string,

    ): Promise<boolean> {

        if (
            credentialId === null ||
            !canManage ||
            busyRef.current ||
            confirmation !== serviceName ||
            Object.keys(changes).length === 0
        ) return false;


        busyRef.current = true;

        setOperation("updating");

        setError(null);


        try {

            const scope = {

                credentialId,

                serviceId,

            };


            await updatePostgresConfiguration(

                scope,

                confirmation,

                changes,

            );


            if (!mounted.current) return true;


            toast.success(
                "Configuration update accepted",
            );


            try {

                const result =
                    await syncPostgresConfiguration(scope);


                if (mounted.current) {

                    setConfiguration(result);

                }

            } catch {

                if (mounted.current) {

                    setError(
                        "Update accepted, but synchronization failed.",
                    );

                    toast.warning(
                        "Synchronize configuration before making further changes.",
                    );

                }

            }


            return true;

        } catch (error) {

            if (mounted.current) {

                toast.error(
                    getConfigurationErrorMessage(error),
                );

            }

            return false;

        } finally {

            busyRef.current = false;

            if (mounted.current) setOperation(null);

        }
    }


    return {

        configuration,

        operation,

        error,

        notSynchronized,

        canManage,

        isBusy: operation !== null,

        refresh,

        synchronize,

        validate,

        update,

    };
}