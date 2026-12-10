import {
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Server,
    Activity,
    Power,
    Plus,
    RefreshCw,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    ServiceList,
} from "../../services/components/ServiceList";

import {
    ServiceActions,
} from "../../services/components/ServiceActions";

import {
    ServiceDialog,
} from "../../services/components/ServiceDialog";

import {
    useGetAivenProjectServicesQuery,
    useSyncAivenServicesMutation,
} from "../../services/services/aivenServiceApi";

import {
    isServiceRunning,
    isServicePoweredOff,
} from "../../services/utils/aivenService.utils";

import {
    normalizeAivenError,
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import type {
    AivenService,
} from "../../services/types/aivenService.types";


interface ProjectServicesTabProps {

    organizationId: string;

    projectId: string;

    credentialId: number | null;
}


const EMPTY_SERVICES: AivenService[] = [];


export function ProjectServicesTab(
    props: ProjectServicesTabProps,
) {

    return (
        <ProjectServicesContent
            key={JSON.stringify([
                props.organizationId,
                props.projectId,
                props.credentialId,
            ])}
            {...props}
        />
    );
}


function ProjectServicesContent({
    organizationId,
    projectId,
    credentialId,
}: ProjectServicesTabProps) {

    const [createOpen, setCreateOpen] =
        useState(false);

    const syncing = useRef(false);


    // Project-specific service records

    const query =
        useGetAivenProjectServicesQuery({

            organizationId,

            projectId,

        });


    const services =
        query.currentData ?? EMPTY_SERVICES;


    // Synchronization mutation

    const [
        syncServices,
        { isLoading: isSyncing },
    ] = useSyncAivenServicesMutation();


    const canManage =
        credentialId !== null &&
        !query.isError &&
        !query.isFetching &&
        !isSyncing;


    // Summary statistics

    const summary = useMemo(() => {

        const running =
            services.filter(isServiceRunning).length;

        const poweredOff =
            services.filter(isServicePoweredOff).length;

        return {

            total: services.length,

            running,

            poweredOff,

            other:
                services.length -
                running -
                poweredOff,

        };

    }, [services]);


    // Synchronize provider services

    async function handleSync() {

        if (
            credentialId === null ||
            !canManage ||
            syncing.current ||
            createOpen
        ) return;


        syncing.current = true;


        try {

            const result = await syncServices({

                credentialId,

                organizationId,

                projectId,

            }).unwrap();


            toast.success(
                `Synchronized ${result.length} services`,
            );

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            syncing.current = false;

        }
    }


    function handleRefresh() {

        if (
            !query.isUninitialized &&
            !query.isFetching
        ) {

            void query.refetch();

        }
    }


    return (
        <div className="space-y-4">

            {/* Section header */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="space-y-1">

                    <h2 className="text-base font-semibold">

                        Project Services

                    </h2>

                    <p className="text-xs text-muted-foreground">

                        Manage services associated with this project.

                    </p>

                </div>


                <div className="flex flex-wrap items-center gap-2">

                    <Button
                        variant="outline"
                        disabled={
                            !canManage ||
                            createOpen
                        }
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
                            : "Sync Services"}

                    </Button>


                    <Button
                        disabled={!canManage}
                        onClick={() => setCreateOpen(true)}
                    >

                        <Plus className="size-4" />

                        Create Service

                    </Button>

                </div>

            </div>


            {/* Summary cards */}

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

                <SummaryCard
                    label="Total Services"
                    value={summary.total}
                    icon={<Server className="size-5 text-primary" />}
                />

                <SummaryCard
                    label="Running"
                    value={summary.running}
                    icon={
                        <Activity className="size-5 text-emerald-600 dark:text-emerald-400" />
                    }
                />

                <SummaryCard
                    label="Powered Off"
                    value={summary.poweredOff}
                    icon={
                        <Power className="size-5 text-muted-foreground" />
                    }
                />

                <SummaryCard
                    label="Other States"
                    value={summary.other}
                    icon={
                        <AlertTriangle className="size-5 text-amber-600 dark:text-amber-400" />
                    }
                />

            </div>


            {/* Data source information */}

            <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">

                Showing locally synchronized services
                for this project. Use Sync Services
                to retrieve the latest provider information.

            </div>


            {/* Credential information */}

            {credentialId === null && (

                <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">

                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />

                    <p className="text-xs text-muted-foreground">

                        Select a credential from the project
                        page header to enable service creation,
                        synchronization and provider operations.

                    </p>

                </div>

            )}


            {/* Reusable service listing */}

            <ServiceList
                services={services}
                isLoading={query.isLoading}
                isFetching={
                    query.isFetching ||
                    isSyncing
                }
                error={
                    query.isError
                        ? normalizeAivenError(query.error)
                        : null
                }
                onRefresh={handleRefresh}
                renderActions={(service) => (

                    <ServiceActions
                        key={JSON.stringify([
                            credentialId,
                            service.id,
                        ])}
                        service={service}
                        credentialId={credentialId}
                        disabled={
                            query.isError ||
                            isSyncing ||
                            query.isFetching
                        }
                    />

                )}
            />


            {/* Create service dialog */}

            {credentialId !== null && (

                <ServiceDialog
                    open={createOpen}
                    credentialId={credentialId}
                    organizationId={organizationId}
                    projectId={projectId}
                    onClose={() => setCreateOpen(false)}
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
    value: number;
    icon: React.ReactNode;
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