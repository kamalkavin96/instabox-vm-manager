import {
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    Database,
    DatabaseZap,
    Plus,
    RefreshCw,
    AlertTriangle,
    CheckCircle2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import {
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import {
    useGetAivenPostgresDatabasesQuery,
    useSyncAivenPostgresDatabasesMutation,
} from "../services/aivenPostgresApi";

import {
    getPostgresResourceSummary,
    isPostgresService,
} from "../utils/aivenPostgres.utils";

import {
    normalizeAivenError,
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    PostgresDatabaseTable,
} from "./components/PostgresDatabaseTable";

import {
    PostgresDatabaseDialog,
} from "./components/PostgresDatabaseDialog";

import {
    PostgresDatabaseDeleteDialog,
} from "./components/PostgresDatabaseDeleteDialog";

import type {
    AivenPostgresDatabase,
} from "../types/aivenPostgres.types";

import type {
    AivenService,
} from "../../services/types/aivenService.types";


interface PostgresDatabasesTabProps {

    service: AivenService;

    credentialId: number | null;

    disabled?: boolean;
}


const EMPTY_DATABASES: AivenPostgresDatabase[] = [];


export function PostgresDatabasesTab(
    props: PostgresDatabasesTabProps,
) {

    if (!isPostgresService(props.service.serviceType)) {

        return (
            <AppEmptyState
                icon={Database}
                title="Unsupported Service"
                description="Database management is available only for PostgreSQL services."
            />
        );

    }


    return (
        <PostgresDatabasesContent
            key={`${props.service.id}:${props.credentialId ?? "local"}`}
            {...props}
        />
    );
}


function PostgresDatabasesContent({
    service,
    credentialId,
    disabled = false,
}: PostgresDatabasesTabProps) {

    const serviceId = service.id;


    // Local UI state

    const [includeMissing, setIncludeMissing] =
        useState(false);

    const [createOpen, setCreateOpen] =
        useState(false);

    const [selectedDatabase, setSelectedDatabase] =
        useState<AivenPostgresDatabase | null>(null);

    const syncing = useRef(false);


    // Database inventory

    const query =
        useGetAivenPostgresDatabasesQuery({

            serviceId,

            includeMissing,

        });


    const databases =
        query.currentData ?? EMPTY_DATABASES;


    // Synchronization

    const [
        syncDatabases,
        { isLoading: isSyncing },
    ] = useSyncAivenPostgresDatabasesMutation();


    // Summary

    const summary = useMemo(

        () => getPostgresResourceSummary(databases),

        [databases],

    );


    const dialogOpen =
        createOpen ||
        selectedDatabase !== null;


    const canManage =

        credentialId !== null &&

        !disabled &&

        !query.isFetching &&

        !query.isError &&

        !isSyncing &&

        !dialogOpen;


    const canSync =

        credentialId !== null &&

        !disabled &&

        !query.isFetching &&

        !isSyncing &&

        !dialogOpen;


    // Refresh local inventory

    function handleRefresh() {

        if (
            query.isFetching ||
            query.isUninitialized ||
            isSyncing ||
            dialogOpen
        ) return;

        void query.refetch();

    }


    // Synchronize with Aiven

    async function handleSync() {

        if (
            credentialId === null ||
            !canSync ||
            syncing.current
        ) return;


        syncing.current = true;


        try {

            await syncDatabases({

                credentialId,

                serviceId,

            }).unwrap();


            toast.success(
                "Database synchronization completed",
            );

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            syncing.current = false;

        }
    }


    function handleDelete(
        database: AivenPostgresDatabase,
    ) {

        if (
            !canManage ||
            !database.present ||
            database.serviceId !== serviceId
        ) return;


        setSelectedDatabase(database);

    }


    return (
        <div className="space-y-4">

            {/* Section header */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="space-y-1">

                    <h2 className="text-base font-semibold">
                        PostgreSQL Databases
                    </h2>

                    <p className="text-xs text-muted-foreground">
                        Manage logical databases in {service.serviceName}.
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
                            : "Sync Databases"}

                    </Button>


                    <Button
                        disabled={!canManage}
                        onClick={() => setCreateOpen(true)}
                    >

                        <Plus className="size-4" />

                        Create Database

                    </Button>

                </div>

            </div>


            {/* Summary cards */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                <SummaryCard
                    label="Loaded Records"
                    value={summary.total}
                    icon={
                        <Database className="size-5 text-primary" />
                    }
                />

                <SummaryCard
                    label="Present Databases"
                    value={summary.present}
                    icon={
                        <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
                    }
                />

                <SummaryCard
                    label="Missing Databases"
                    value={
                        includeMissing
                            ? summary.missing
                            : "Hidden"
                    }
                    icon={
                        <DatabaseZap className="size-5 text-amber-600 dark:text-amber-400" />
                    }
                />

            </div>


            {/* Data source information */}

            <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">

                Showing locally synchronized database records.
                Use Sync Databases to retrieve the latest
                database inventory from Aiven.

            </div>


            {/* Credential warning */}

            {credentialId === null && (

                <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">

                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />

                    <p className="text-xs text-muted-foreground">

                        Select a credential to enable database
                        creation, deletion and synchronization.

                    </p>

                </div>

            )}


            {/* Include missing records */}

            <div className="flex items-center gap-2 rounded-md border bg-card p-3">

                <Label className="flex cursor-pointer items-center gap-2">

                    <input
                        type="checkbox"
                        checked={includeMissing}
                        disabled={
                            isSyncing ||
                            dialogOpen
                        }
                        className="size-4 accent-primary"
                        onChange={(event) =>
                            setIncludeMissing(
                                event.target.checked,
                            )
                        }
                    />

                    Include missing databases

                </Label>

            </div>


            {/* Database table */}

            <PostgresDatabaseTable
                key={String(includeMissing)}
                databases={databases}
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
                onDelete={handleDelete}
            />


            {/* Create database */}

            {credentialId !== null && (

                <PostgresDatabaseDialog
                    open={createOpen}
                    serviceId={serviceId}
                    credentialId={credentialId}
                    onClose={() => setCreateOpen(false)}
                />

            )}


            {/* Delete database */}

            {credentialId !== null &&
                selectedDatabase !== null && (

                    <PostgresDatabaseDeleteDialog
                        open
                        credentialId={credentialId}
                        database={selectedDatabase}
                        onClose={() =>
                            setSelectedDatabase(null)
                        }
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