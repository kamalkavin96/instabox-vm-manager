import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    Network,
    Loader2,
    RefreshCw,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    useGetAivenPostgresDatabasesQuery,
    useGetAivenPostgresUsersQuery,
    useCreateAivenPostgresPoolMutation,
    useUpdateAivenPostgresPoolMutation,
    useSyncAivenPostgresPoolsMutation,
    useSyncAivenPostgresDatabasesMutation,
    useSyncAivenPostgresUsersMutation,
} from "../../services/aivenPostgresApi";

import {
    isValidPostgresPoolName,
    isValidPostgresPoolSize,
    isValidPostgresPoolMode,
    POSTGRES_POOL_MODES,
    POSTGRES_POOL_MODE_LABELS,
} from "../../utils/aivenPostgres.utils";

import {
    getAivenErrorMessage,
} from "../../../utils/aivenError.utils";

import type {
    AivenPostgresPool,
    AivenPostgresPoolMode,
    AivenPostgresPoolCreateRequest,
    AivenPostgresPoolUpdateRequest,
} from "../../types/aivenPostgres.types";


interface PostgresPoolDialogProps {

    open: boolean;

    serviceId: number;

    credentialId: number;

    pool?: AivenPostgresPool;

    onClose: () => void;
}


const selectClassName =
    "flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50";


export function PostgresPoolDialog(
    props: PostgresPoolDialogProps,
) {

    if (!props.open) return null;

    return (
        <PoolForm
            key={`${props.serviceId}:${props.credentialId}:${props.pool?.id ?? "create"}`}
            {...props}
        />
    );
}


function PoolForm({
    open,
    serviceId,
    credentialId,
    pool,
    onClose,
}: PostgresPoolDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const syncingDependencies = useRef(false);

    const isEdit = pool !== undefined;


    const [poolName, setPoolName] =
        useState(pool?.poolName ?? "");

    const [database, setDatabase] =
        useState(pool?.databaseName ?? "");

    const [username, setUsername] =
        useState(pool?.username ?? "");

    const [poolMode, setPoolMode] =
        useState(pool?.poolMode ?? "");

    const [poolSize, setPoolSize] =
        useState(
            pool?.poolSize == null
                ? ""
                : String(pool.poolSize),
        );

    const [error, setError] =
        useState<string | null>(null);


    // Database and user inventory

    const databaseQuery =
        useGetAivenPostgresDatabasesQuery({

            serviceId,

            includeMissing: false,

        });


    const userQuery =
        useGetAivenPostgresUsersQuery({

            serviceId,

            includeMissing: false,

        });


    const databases =
        databaseQuery.currentData ?? [];

    const users =
        userQuery.currentData ?? [];


    // Preserve existing values when editing a pool,
    // even if the local dependency inventory is stale.

    const databaseOptions = Array.from(

        new Set([

            ...databases
                .filter((item) => item.present)
                .map((item) => item.databaseName),

            ...(pool?.databaseName
                ? [pool.databaseName]
                : []),

        ]),

    ).sort();


    const userOptions = Array.from(

        new Set([

            ...users
                .filter((item) => item.present)
                .map((item) => item.username),

            ...(pool?.username
                ? [pool.username]
                : []),

        ]),

    ).sort();


    // Mutations

    const [
        createPool,
        { isLoading: isCreating },
    ] = useCreateAivenPostgresPoolMutation();

    const [
        updatePool,
        { isLoading: isUpdating },
    ] = useUpdateAivenPostgresPoolMutation();

    const [
        syncPools,
        { isLoading: isSyncing },
    ] = useSyncAivenPostgresPoolsMutation();

    const [
        syncDatabases,
        { isLoading: isSyncingDatabases },
    ] = useSyncAivenPostgresDatabasesMutation();

    const [
        syncUsers,
        { isLoading: isSyncingUsers },
    ] = useSyncAivenPostgresUsersMutation();


    const busy =
        isCreating ||
        isUpdating ||
        isSyncing;


    const dependenciesBusy =
        databaseQuery.isFetching ||
        userQuery.isFetching ||
        isSyncingDatabases ||
        isSyncingUsers;


    const dependenciesError =
        databaseQuery.isError ||
        userQuery.isError;


    const numericPoolSize =
        poolSize.trim() === ""
            ? undefined
            : Number(poolSize);


    const valid =

        isValidPostgresPoolName(poolName) &&

        databaseOptions.includes(database) &&

        database.length <= 63 &&

        (
            username === "" ||
            (
                userOptions.includes(username) &&
                username.length <= 64
            )
        ) &&

        (
            poolMode === "" ||
            isValidPostgresPoolMode(poolMode)
        ) &&

        (
            numericPoolSize === undefined ||
            isValidPostgresPoolSize(numericPoolSize)
        ) &&

        (!isEdit || pool.present);


    function buildUpdateRequest():
        AivenPostgresPoolUpdateRequest {

        if (!pool) return {};


        const request:
            AivenPostgresPoolUpdateRequest = {};


        if (database !== pool.databaseName) {

            request.database = database;

        }


        if (
            username !== "" &&
            username !== pool.username
        ) {

            request.username = username;

        }


        if (
            isValidPostgresPoolMode(poolMode) &&
            poolMode !== pool.poolMode
        ) {

            request.pool_mode = poolMode;

        }


        if (
            numericPoolSize !== undefined &&
            numericPoolSize !== pool.poolSize
        ) {

            request.pool_size = numericPoolSize;

        }


        return request;
    }


    const hasChanges =
        !isEdit ||
        Object.keys(buildUpdateRequest()).length > 0;


    async function handleSyncDependencies() {

        if (
            busy ||
            dependenciesBusy ||
            syncingDependencies.current
        ) return;


        syncingDependencies.current = true;


        try {

            const results = await Promise.allSettled([

                syncDatabases({

                    credentialId,

                    serviceId,

                }).unwrap(),

                syncUsers({

                    credentialId,

                    serviceId,

                }).unwrap(),

            ]);


            if (
                results.every(
                    (result) => result.status === "fulfilled",
                )
            ) {

                toast.success(
                    "Databases and users synchronized",
                );

            } else {

                toast.warning(
                    "Some inventory synchronization requests failed.",
                );

            }

        } finally {

            syncingDependencies.current = false;

        }
    }


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();


        if (
            !valid ||
            !hasChanges ||
            busy ||
            dependenciesBusy ||
            dependenciesError ||
            submitting.current
        ) return;


        submitting.current = true;

        setError(null);


        try {

            if (pool) {

                await updatePool({

                    credentialId,

                    serviceId,

                    poolName: pool.poolName,

                    request: buildUpdateRequest(),

                }).unwrap();

            } else {

                const request:
                    AivenPostgresPoolCreateRequest = {

                        pool_name: poolName.trim(),

                        database,

                        ...(username && {
                            username,
                        }),

                        ...(poolMode && {
                            pool_mode:
                                poolMode as AivenPostgresPoolMode,
                        }),

                        ...(numericPoolSize !== undefined && {
                            pool_size: numericPoolSize,
                        }),

                    };


                await createPool({

                    credentialId,

                    serviceId,

                    request,

                }).unwrap();

            }


            toast.success(

                isEdit

                    ? "Connection pool updated"

                    : "Connection pool created",

            );


            try {

                await syncPools({

                    credentialId,

                    serviceId,

                }).unwrap();

            } catch {

                toast.warning(
                    "Pool saved, but synchronization failed. Use Sync Pools to refresh.",
                );

            }


            onClose();

        } catch (error) {

            const message =
                getAivenErrorMessage(error);

            setError(message);

            toast.error(message);

        } finally {

            submitting.current = false;

        }
    }


    return (
        <AppModal
            open={open}
            onClose={onClose}
            title={
                isEdit
                    ? "Edit Connection Pool"
                    : "Create Connection Pool"
            }
            description="Configure PostgreSQL connection pooling."
            icon={<Network className="size-5" />}
            busy={busy || dependenciesBusy}
            width={600}
            height={700}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={busy || dependenciesBusy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        disabled={
                            !valid ||
                            !hasChanges ||
                            busy ||
                            dependenciesBusy ||
                            dependenciesError
                        }
                    >

                        {busy && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        {isEdit
                            ? "Save Changes"
                            : "Create Pool"}

                    </Button>

                </div>

            }
        >

            <form
                id={formId}
                onSubmit={handleSubmit}
                className="space-y-5"
            >

                <fieldset
                    disabled={busy || dependenciesBusy}
                    className="space-y-4"
                >

                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-name`}>
                            Pool Name *
                        </Label>

                        <Input
                            id={`${formId}-name`}
                            value={poolName}
                            maxLength={63}
                            readOnly={isEdit}
                            required
                            placeholder="application_pool"
                            onChange={(event) =>
                                setPoolName(event.target.value)
                            }
                        />

                    </div>


                    <div className="flex items-center justify-between gap-2 rounded-md border bg-muted/30 p-3">

                        <p className="text-xs text-muted-foreground">
                            Database and user inventory
                        </p>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy || dependenciesBusy}
                            onClick={handleSyncDependencies}
                        >

                            <RefreshCw
                                className={
                                    dependenciesBusy
                                        ? "size-4 animate-spin"
                                        : "size-4"
                                }
                            />

                            Sync Inventory

                        </Button>

                    </div>


                    {dependenciesError && (

                        <div className="space-y-2 rounded-md border border-destructive/30 p-3">

                            <p className="text-xs text-destructive">
                                Unable to load databases or users.
                            </p>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {

                                    void databaseQuery.refetch();

                                    void userQuery.refetch();

                                }}
                            >
                                Retry
                            </Button>

                        </div>

                    )}


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-database`}>
                            Database *
                        </Label>

                        <select
                            id={`${formId}-database`}
                            className={selectClassName}
                            value={database}
                            required
                            onChange={(event) =>
                                setDatabase(event.target.value)
                            }
                        >

                            <option value="">
                                Select database
                            </option>

                            {databaseOptions.map((name) => (

                                <option
                                    key={name}
                                    value={name}
                                >
                                    {name}
                                </option>

                            ))}

                        </select>


                        {databaseOptions.length === 0 && (

                            <p className="text-xs text-muted-foreground">
                                Synchronize or create a database first.
                            </p>

                        )}

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-username`}>
                            Username
                        </Label>

                        <select
                            id={`${formId}-username`}
                            className={selectClassName}
                            value={username}
                            onChange={(event) =>
                                setUsername(event.target.value)
                            }
                        >

                            <option value="">
                                {isEdit
                                    ? "Keep existing username"
                                    : "Not specified"}
                            </option>

                            {userOptions.map((name) => (

                                <option
                                    key={name}
                                    value={name}
                                >
                                    {name}
                                </option>

                            ))}

                        </select>

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-mode`}>
                            Pool Mode
                        </Label>

                        <select
                            id={`${formId}-mode`}
                            className={selectClassName}
                            value={poolMode}
                            onChange={(event) =>
                                setPoolMode(event.target.value)
                            }
                        >

                            <option value="">
                                {isEdit
                                    ? "Keep existing mode"
                                    : "Provider default"}
                            </option>

                            {poolMode &&
                                !isValidPostgresPoolMode(poolMode) && (

                                    <option value={poolMode}>
                                        {poolMode} (Existing)
                                    </option>

                                )}

                            {POSTGRES_POOL_MODES.map((mode) => (

                                <option
                                    key={mode}
                                    value={mode}
                                >
                                    {POSTGRES_POOL_MODE_LABELS[mode]}
                                </option>

                            ))}

                        </select>

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-size`}>
                            Pool Size
                        </Label>

                        <Input
                            id={`${formId}-size`}
                            type="number"
                            min={1}
                            max={10000}
                            step={1}
                            value={poolSize}
                            placeholder={
                                isEdit
                                    ? "Keep existing size"
                                    : "Provider default"
                            }
                            onChange={(event) =>
                                setPoolSize(event.target.value)
                            }
                        />

                        <p className="text-xs text-muted-foreground">
                            Allowed range: 1–10,000.
                            Actual limits depend on the service plan.
                        </p>

                    </div>

                </fieldset>


                {isEdit && (

                    <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-xs">

                        Changing connection pool settings may
                        affect connected applications.

                    </div>

                )}


                {error && (

                    <p
                        role="alert"
                        className="rounded-md border border-destructive/30 p-3 text-sm text-destructive"
                    >
                        {error}
                    </p>

                )}

            </form>

        </AppModal>
    );
}