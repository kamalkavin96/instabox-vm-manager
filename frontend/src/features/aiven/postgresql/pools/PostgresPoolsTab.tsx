import {
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    Network,
    Plus,
    RefreshCw,
    CheckCircle2,
    AlertTriangle,
    Layers,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import {
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import {
    useGetAivenPostgresPoolsQuery,
    useSyncAivenPostgresPoolsMutation,
} from "../services/aivenPostgresApi";

import {
    isPostgresService,
    getPostgresResourceSummary,
} from "../utils/aivenPostgres.utils";

import {
    normalizeAivenError,
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    PostgresPoolTable,
} from "./components/PostgresPoolTable";

import {
    PostgresPoolDialog,
} from "./components/PostgresPoolDialog";

import {
    PostgresPoolDetailsDialog,
} from "./components/PostgresPoolDetailsDialog";

import {
    PostgresPoolDeleteDialog,
} from "./components/PostgresPoolDeleteDialog";

import type {
    AivenPostgresPool,
} from "../types/aivenPostgres.types";

import type {
    AivenService,
} from "../../services/types/aivenService.types";


interface PostgresPoolsTabProps {

    service: AivenService;

    credentialId: number | null;

    disabled?: boolean;
}


type PoolDialogState =

    | { type: "closed" }

    | { type: "create" }

    | {
        type: "view";
        pool: AivenPostgresPool;
    }

    | {
        type: "edit";
        pool: AivenPostgresPool;
    }

    | {
        type: "delete";
        pool: AivenPostgresPool;
    };


const EMPTY_POOLS: AivenPostgresPool[] = [];


export function PostgresPoolsTab(
    props: PostgresPoolsTabProps,
) {

    if (!isPostgresService(props.service.serviceType)) {

        return (
            <AppEmptyState
                icon={Network}
                title="Unsupported Service"
                description="Connection pool management is available only for PostgreSQL."
            />
        );

    }


    return (
        <PostgresPoolsContent
            key={`${props.service.id}:${props.credentialId ?? "local"}`}
            {...props}
        />
    );
}


function PostgresPoolsContent({
    service,
    credentialId,
    disabled = false,
}: PostgresPoolsTabProps) {

    const serviceId = service.id;

    const syncing = useRef(false);


    const [includeMissing, setIncludeMissing] =
        useState(false);

    const [dialog, setDialog] =
        useState<PoolDialogState>({
            type: "closed",
        });


    const query = useGetAivenPostgresPoolsQuery({

        serviceId,

        includeMissing,

    });


    const pools =
        query.currentData ?? EMPTY_POOLS;


    const [
        syncPools,
        { isLoading: isSyncing },
    ] = useSyncAivenPostgresPoolsMutation();


    const summary = useMemo(() => {

        const presentPools = pools.filter(
            (pool) => pool.present,
        );


        const totalPoolSize = presentPools.reduce(

            (total, pool) =>
                total + (pool.poolSize ?? 0),

            0,

        );


        return {

            ...getPostgresResourceSummary(pools),

            totalPoolSize,

        };

    }, [pools]);


    const dialogOpen =
        dialog.type !== "closed";


    const canSync =

        credentialId !== null &&

        !disabled &&

        !query.isFetching &&

        !isSyncing &&

        !dialogOpen;


    const canManage =

        canSync &&

        !query.isError;


    function closeDialog() {

        setDialog({
            type: "closed",
        });

    }


    function handleRefresh() {

        if (
            query.isFetching ||
            query.isUninitialized ||
            isSyncing ||
            dialogOpen
        ) return;


        void query.refetch();

    }


    async function handleSync() {

        if (
            credentialId === null ||
            !canSync ||
            syncing.current
        ) return;


        syncing.current = true;


        try {

            await syncPools({

                credentialId,

                serviceId,

            }).unwrap();


            toast.success(
                "Connection pools synchronized",
            );

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            syncing.current = false;

        }
    }


    function handleView(
        pool: AivenPostgresPool,
    ) {

        if (
            dialogOpen ||
            pool.serviceId !== serviceId
        ) return;


        setDialog({

            type: "view",

            pool,

        });

    }


    function canManagePool(
        pool: AivenPostgresPool,
    ): boolean {

        return (

            canManage &&

            pool.present &&

            pool.serviceId === serviceId

        );
    }


    function handleEdit(
        pool: AivenPostgresPool,
    ) {

        if (!canManagePool(pool)) return;


        setDialog({

            type: "edit",

            pool,

        });

    }


    function handleDelete(
        pool: AivenPostgresPool,
    ) {

        if (!canManagePool(pool)) return;


        setDialog({

            type: "delete",

            pool,

        });

    }


    return (
        <div className="space-y-4">

            {/* Header */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="space-y-1">

                    <h2 className="text-base font-semibold">
                        PostgreSQL Connection Pools
                    </h2>

                    <p className="text-xs text-muted-foreground">
                        Manage PgBouncer pools in {service.serviceName}.
                    </p>

                </div>


                <div className="flex flex-wrap gap-2">

                    <Button
                        variant="outline"
                        disabled={!canSync}
                        onClick={handleSync}
                    >

                        <RefreshCw
                            className={
                                isSyncing
                                    ? "size-4 animate-spin"
                                    : "size-4"
                            }
                        />

                        {isSyncing
                            ? "Synchronizing..."
                            : "Sync Pools"}

                    </Button>


                    <Button
                        disabled={!canManage}
                        onClick={() =>
                            setDialog({ type: "create" })
                        }
                    >

                        <Plus className="size-4" />

                        Create Pool

                    </Button>

                </div>

            </div>


            {/* Summary cards */}

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

                <SummaryCard
                    label="Loaded Records"
                    value={summary.total}
                    icon={
                        <Network className="size-5 text-primary" />
                    }
                />

                <SummaryCard
                    label="Present Pools"
                    value={summary.present}
                    icon={
                        <CheckCircle2 className="size-5 text-emerald-600" />
                    }
                />

                <SummaryCard
                    label="Missing Pools"
                    value={
                        includeMissing
                            ? summary.missing
                            : "Hidden"
                    }
                    icon={
                        <AlertTriangle className="size-5 text-amber-600" />
                    }
                />

                <SummaryCard
                    label="Known Configured Pool Size"
                    value={summary.totalPoolSize}
                    icon={
                        <Layers className="size-5 text-primary" />
                    }
                />

            </div>


            {/* Information */}

            <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">

                Showing locally synchronized connection pools.
                Configured pool size is not the number of
                currently active database connections.

            </div>


            {/* Credential warning */}

            {credentialId === null && (

                <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">

                    <AlertTriangle className="size-4 shrink-0 text-amber-600" />

                    <p className="text-xs text-muted-foreground">

                        Select a credential to enable pool
                        creation, editing, deletion and
                        synchronization.

                    </p>

                </div>

            )}


            {/* Include missing */}

            <div className="rounded-md border bg-card p-3">

                <Label className="flex cursor-pointer items-center gap-2">

                    <input
                        type="checkbox"
                        checked={includeMissing}
                        disabled={isSyncing || dialogOpen}
                        className="size-4 accent-primary"
                        onChange={(event) =>
                            setIncludeMissing(
                                event.target.checked,
                            )
                        }
                    />

                    Include missing connection pools

                </Label>

            </div>


            {/* Pool table */}

            <PostgresPoolTable
                key={String(includeMissing)}
                pools={pools}
                credentialId={credentialId}
                isLoading={
                    query.isLoading ||
                    (
                        query.isFetching &&
                        !query.currentData
                    )
                }
                isFetching={
                    query.isFetching ||
                    isSyncing
                }
                actionsDisabled={!canManage}
                error={
                    query.isError
                        ? normalizeAivenError(query.error)
                        : null
                }
                onRefresh={handleRefresh}
                onView={handleView}
                onEdit={handleEdit}
                onDelete={handleDelete}
            />


            {/* Create pool */}

            {credentialId !== null &&
                dialog.type === "create" && (

                    <PostgresPoolDialog
                        open
                        serviceId={serviceId}
                        credentialId={credentialId}
                        onClose={closeDialog}
                    />

                )}


            {/* View details */}

            {dialog.type === "view" && (

                <PostgresPoolDetailsDialog
                    serviceId={serviceId}
                    poolName={dialog.pool.poolName}
                    onClose={closeDialog}
                />

            )}


            {/* Edit pool */}

            {credentialId !== null &&
                dialog.type === "edit" && (

                    <PostgresPoolDialog
                        open
                        serviceId={serviceId}
                        credentialId={credentialId}
                        pool={dialog.pool}
                        onClose={closeDialog}
                    />

                )}


            {/* Delete pool */}

            {credentialId !== null &&
                dialog.type === "delete" && (

                    <PostgresPoolDeleteDialog
                        pool={dialog.pool}
                        credentialId={credentialId}
                        onClose={closeDialog}
                    />

                )}

        </div>
    );
}


function SummaryCard({
    label,
    value,
    icon,
}: {
    label: string;
    value: number | string;
    icon: ReactNode;
}) {

    return (
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4">

            <div className="space-y-1">

                <p className="text-xs text-muted-foreground">
                    {label}
                </p>

                <p className="text-2xl font-semibold tabular-nums">
                    {value}
                </p>

            </div>

            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">

                {icon}

            </div>

        </div>
    );
}