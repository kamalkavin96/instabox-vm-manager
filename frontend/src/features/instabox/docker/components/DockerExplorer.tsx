import { useMemo } from "react";

import {
    Container,
    Layers,
    HardDrive,
    Network,
    AlertCircle,
} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";

import {
    Tabs,
    TabsContent,
} from "@/components/ui/tabs";

import DockerResourceTabs from "./DockerResourceTabs";
import DockerFilters from "./DockerFilters";
import DockerHeaderActions from "./DockerHeaderActions";

import DockerContainersTable from "./tables/DockerContainersTable";
import DockerImagesTable from "./tables/DockerImagesTable";
import DockerVolumesTable from "./tables/DockerVolumesTable";
import DockerNetworksTable from "./tables/DockerNetworksTable";

import {
    useGetDockerFleetQuery,
    useSyncDockerResourcesMutation,
} from "../services/dockerApi";

import { useDockerFilters } from "../hooks/useDockerFilters";

import {
    EMPTY_DOCKER_FLEET,
    DOCKER_RESOURCE_LABELS,
} from "../constants/docker.constants";

import {
    buildDockerMachineOptions,
    getDockerError,
    getContainerState,
} from "../utils/docker.utils";

import type {
    DockerResourceType,
} from "../types/docker.types";

interface Props {
    machineId?: string;
    embedded?: boolean;
}

export default function DockerExplorer({
    machineId,
    embedded = false,
}: Readonly<Props>) {

    const {
        currentData,
        error,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetDockerFleetQuery(machineId, {

        pollingInterval: 30000,

        skipPollingIfUnfocused: true,

        refetchOnFocus: true,

        refetchOnReconnect: true,

        refetchOnMountOrArgChange: true,
    });

    const [
        syncDocker,
        { isLoading: isSyncing },
    ] = useSyncDockerResourcesMutation();

    const fleet = currentData ?? EMPTY_DOCKER_FLEET;

    const loading = isLoading ||
        (isFetching && !currentData);

    const machineOptions = useMemo(
        () => buildDockerMachineOptions(fleet),
        [fleet]
    );

    const {
        activeTab,
        filters,
        scopedFleet,
        filteredFleet,
        counts,
        selectedMachineId,
        hasActiveFilters,
        updateFilter,
        changeTab,
        resetFilters,
    } = useDockerFilters(fleet, machineId);

    const statistics = useMemo(() => {
        let running = 0;
        let stopped = 0;
        let paused = 0;
        let restarting = 0;

        for (const container of scopedFleet.containers) {
            const state = getContainerState(container);

            if (state === "running") running++;
            if (state === "stopped") stopped++;
            if (state === "paused") paused++;
            if (state === "restarting") restarting++;
        }

        return {
            running,
            stopped,
            paused,
            restarting,
        };
    }, [scopedFleet.containers]);

    const visibleCount = filteredFleet[activeTab].length;

    const totalCount = counts[activeTab];

    async function handleSync() {

        try {

            const response = await syncDocker(
                selectedMachineId
            ).unwrap();

            // Fleet synchronization

            if ("total" in response) {

                if (response.total === 0) {

                    toast.info("No machines available.");

                    return;
                }

                const message =
                    `Synced: ${response.synced}, ` +
                    `Offline: ${response.offline}, ` +
                    `Failed: ${response.failed}, ` +
                    `Other: ${response.other}`;

                if (
                    response.failed > 0 ||
                    response.offline > 0 ||
                    response.other > 0
                ) {

                    toast.warning(message);

                } else {

                    toast.success(message);
                }

                return;
            }

            // Single machine synchronization

            switch (response.state) {

                case "SYNCED":

                    toast.success(
                        "Docker resources synchronized successfully."
                    );

                    break;

                case "SYNCING":

                    toast.info(
                        "Docker synchronization is already running."
                    );

                    break;

                case "OFFLINE":

                    toast.warning(
                        "Machine SSH connection is unavailable."
                    );

                    break;

                case "FAILED":

                    toast.error(
                        "Docker synchronization failed."
                    );

                    break;

                case "NOT_FOUND":

                    toast.error(
                        "Machine not found."
                    );

                    break;

                default:

                    toast.warning(
                        "Docker synchronization status is unknown."
                    );
            }

        } catch (error) {

            toast.error(
                getDockerError(
                    error,
                    "Failed to synchronize Docker resources."
                )
            );
        }
    }

    const headerActions = (
        <DockerHeaderActions
            fetching={isFetching}
            syncing={isSyncing}
            onRefresh={() => void refetch()}
            onSync={() => void handleSync()}
        />
    );

    const tableProps = {
        loading,
        hideMachineColumn: Boolean(machineId),
        hasActiveFilters,
    };

    const showTables = !isError || Boolean(currentData);

    return (
        <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">

            {/* Fleet header */}
            {!embedded ? (
                <AppPageHeader
                    title="Docker Explorer"
                    icon={
                        <Container className="size-6 text-primary" />
                    }
                    className="mb-3 shrink-0 pb-3"
                    metadata={
                        <div className="flex flex-wrap items-center gap-4">

                            <span className="inline-flex items-center gap-1.5">
                                <Container className="size-3.5 text-muted-foreground" />

                                <strong className="text-foreground">
                                    {loading ? "-" : counts.containers}
                                </strong>

                                Containers
                            </span>

                            <span className="inline-flex items-center gap-1.5">
                                <Layers className="size-3.5 text-muted-foreground" />

                                <strong className="text-foreground">
                                    {loading ? "-" : counts.images}
                                </strong>

                                Images
                            </span>

                            <span className="inline-flex items-center gap-1.5">
                                <HardDrive className="size-3.5 text-muted-foreground" />

                                <strong className="text-foreground">
                                    {loading ? "-" : counts.volumes}
                                </strong>

                                Volumes
                            </span>

                            <span className="inline-flex items-center gap-1.5">
                                <Network className="size-3.5 text-muted-foreground" />

                                <strong className="text-foreground">
                                    {loading ? "-" : counts.networks}
                                </strong>

                                Networks
                            </span>
                        </div>
                    }
                    actions={headerActions}
                />
            ) : (
                /* Embedded machine header */
                <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Container className="size-4 text-primary" />

                        <h2 className="text-sm font-semibold">
                            Docker Resources
                        </h2>
                    </div>

                    {headerActions}
                </div>
            )}

            <Tabs
                value={activeTab}
                onValueChange={(value) =>
                    changeTab(value as DockerResourceType)
                }
                className="flex min-h-0 min-w-0 flex-1 flex-col gap-0"
            >

                {/* Resource tabs */}
                <DockerResourceTabs
                    counts={counts}
                    loading={loading}
                />

                {/* Filters */}
                <div className="shrink-0 pt-3">
                    <DockerFilters
                        activeTab={activeTab}
                        filters={filters}
                        machines={machineOptions}
                        hideMachineFilter={Boolean(machineId)}
                        hasActiveFilters={hasActiveFilters}
                        onChange={updateFilter}
                        onReset={resetFilters}
                    />
                </div>

                {/* Result count and container statistics */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 py-3">

                    <p className="text-xs text-muted-foreground">
                        Showing{" "}

                        <strong className="text-foreground">
                            {loading ? "-" : visibleCount}
                        </strong>

                        {" "}of{" "}

                        <strong className="text-foreground">
                            {loading ? "-" : totalCount}
                        </strong>

                        {" "}
                        {DOCKER_RESOURCE_LABELS[activeTab].toLowerCase()}
                    </p>

                    {activeTab === "containers" && (
                        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">

                            <span className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-emerald-500" />

                                <strong className="text-foreground">
                                    {statistics.running}
                                </strong>

                                Running
                            </span>

                            <span className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-red-500" />

                                <strong className="text-foreground">
                                    {statistics.stopped}
                                </strong>

                                Stopped
                            </span>

                            <span className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-amber-500" />

                                <strong className="text-foreground">
                                    {statistics.paused}
                                </strong>

                                Paused
                            </span>

                            <span className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-blue-500" />

                                <strong className="text-foreground">
                                    {statistics.restarting}
                                </strong>

                                Restarting
                            </span>
                        </div>
                    )}
                </div>

                {/* Background progress */}
                {(isFetching || isSyncing) && (
                    <div className="mb-2 h-0.5 shrink-0 overflow-hidden rounded-full bg-primary/10">
                        <div className="h-full w-1/3 animate-pulse rounded-full bg-primary" />
                    </div>
                )}

                {/* Error state */}
                {isError && (
                    <div
                        role="alert"
                        className="mb-3 flex shrink-0 items-center gap-3 rounded-md border border-destructive/20 bg-destructive/5 p-3"
                    >
                        <AlertCircle className="size-5 shrink-0 text-destructive" />

                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-destructive">
                                Failed to load Docker resources
                            </p>

                            <p className="text-xs text-muted-foreground">
                                {getDockerError(
                                    error,
                                    "Check the backend connection and try again."
                                )}
                            </p>
                        </div>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={isFetching}
                            onClick={() => void refetch()}
                        >
                            Retry
                        </Button>
                    </div>
                )}

                {showTables && (
                    <>
                        <TabsContent
                            value="containers"
                            className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
                        >
                            <DockerContainersTable
                                containers={filteredFleet.containers}
                                {...tableProps}
                            />
                        </TabsContent>

                        <TabsContent
                            value="images"
                            className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
                        >
                            <DockerImagesTable
                                images={filteredFleet.images}
                                {...tableProps}
                            />
                        </TabsContent>

                        <TabsContent
                            value="volumes"
                            className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
                        >
                            <DockerVolumesTable
                                volumes={filteredFleet.volumes}
                                {...tableProps}
                            />
                        </TabsContent>

                        <TabsContent
                            value="networks"
                            className="mt-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
                        >
                            <DockerNetworksTable
                                networks={filteredFleet.networks}
                                {...tableProps}
                            />
                        </TabsContent>
                    </>
                )}
            </Tabs>
        </div>
    );
}