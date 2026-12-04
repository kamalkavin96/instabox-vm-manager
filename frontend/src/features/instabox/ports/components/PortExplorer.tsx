import { useMemo, useState } from "react";

import {
    Network,
    Server,
    Globe,
    RefreshCw,
    SlidersHorizontal,
    AlertCircle,
    Radio,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import PortFilters from "./PortFilters";
import PortTable from "./PortTable";
import RenamePortDialog from "./RenamePortDialog";

import { useGetAllMachinePortsQuery } from "../services/portApi";
import { usePortFilters } from "../hooks/usePortFilters";
import { usePortEvents } from "../hooks/usePortEvents";

import {
    EMPTY_PORTS,
    getPortError,
    normalize,
} from "../utils/port.utils";

import type { MachinePort } from "../types/port.types";

interface Props {
    machineId?: string;
    embedded?: boolean;
}

export default function PortExplorer({
    machineId,
    embedded = false,
}: Readonly<Props>) {
    const [showAdvanced, setShowAdvanced] = useState(false);

    const [selectedPort, setSelectedPort] =
        useState<MachinePort | null>(null);

    const {
        data,
        error,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetAllMachinePortsQuery(undefined, {
        refetchOnFocus: true,
        refetchOnReconnect: true,
    });

    const eventStatus = usePortEvents();

    const allPorts = Array.isArray(data)
        ? data
        : EMPTY_PORTS;

    // Scope ports to a single machine when embedded.
    const ports = useMemo(() => {
        if (!machineId) return allPorts;

        return allPorts.filter(
            (port) => port.machineId === machineId
        );
    }, [allPorts, machineId]);

    const {
        filters,
        options,
        sort,
        sortedPorts,
        hasActiveFilters,
        updateFilter,
        resetFilters,
        handleSort,
    } = usePortFilters(ports);

    const statistics = useMemo(() => {
        const machines = new Set<string>();

        let publicPorts = 0;
        let privatePorts = 0;

        for (const port of ports) {
            if (port.machineId) {
                machines.add(port.machineId);
            }

            const access = normalize(port.access);

            if (access === "public") publicPorts++;
            if (access === "private") privatePorts++;
        }

        return {
            total: ports.length,
            machines: machines.size,
            public: publicPorts,
            private: privatePorts,
        };
    }, [ports]);

    const actions = (
        <>
            <Button
                size="sm"
                variant={showAdvanced ? "secondary" : "outline"}
                aria-pressed={showAdvanced}
                onClick={() =>
                    setShowAdvanced((previous) => !previous)
                }
            >
                <SlidersHorizontal className="size-3.5 text-primary" />
                Advanced Filters
            </Button>

            <Button
                size="sm"
                variant="outline"
                disabled={isFetching}
                onClick={() => void refetch()}
            >
                <RefreshCw className={cn(
                    "size-3.5 text-primary",
                    isFetching && "animate-spin"
                )} />

                Refresh
            </Button>
        </>
    );

    const liveStatus = (
        <span className={cn(
            "inline-flex items-center gap-1.5 text-xs",
            eventStatus === "connected"
                ? "text-emerald-600 dark:text-emerald-400"
                : eventStatus === "connecting"
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground"
        )}>
            <Radio className="size-3.5" />

            {eventStatus === "connected"
                ? "Live"
                : eventStatus === "connecting"
                    ? "Connecting"
                    : "Reconnecting"}
        </span>
    );

    return (
        <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden">

            {/* Fleet page header */}
            {!embedded ? (
                <AppPageHeader
                    title="Ports"
                    className="mb-3 shrink-0 pb-3"
                    icon={
                        <Network className="size-6 text-primary" />
                    }
                    metadata={
                        <>
                            <span className="inline-flex items-center gap-1.5">
                                <Network className="size-3.5 text-muted-foreground" />

                                <strong className="text-foreground">
                                    {isLoading ? "-" : statistics.total}
                                </strong>

                                Ports
                            </span>

                            <span className="inline-flex items-center gap-1.5">
                                <Server className="size-3.5 text-muted-foreground" />

                                <strong className="text-foreground">
                                    {isLoading ? "-" : statistics.machines}
                                </strong>

                                Machines
                            </span>

                            <span className="inline-flex items-center gap-1.5">
                                <Globe className="size-3.5 text-emerald-600 dark:text-emerald-400" />

                                <strong className="text-foreground">
                                    {isLoading ? "-" : statistics.public}
                                </strong>

                                Public
                            </span>

                            {liveStatus}
                        </>
                    }
                    actions={actions}
                />
            ) : (
                /* Compact machine tab header */
                <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                        <Network className="size-4 text-primary" />

                        <h2 className="text-sm font-semibold">
                            Machine Ports
                        </h2>

                        <span className="rounded-sm bg-muted px-2 py-1 text-xs font-medium">
                            {isLoading ? "-" : statistics.total}
                        </span>

                        {liveStatus}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {actions}
                    </div>
                </div>
            )}

            {/* Search and filters */}
            <PortFilters
                filters={filters}
                options={options}
                showAdvanced={showAdvanced}
                hasActiveFilters={hasActiveFilters}
                hideMachineFilter={Boolean(machineId)}
                onChange={updateFilter}
                onReset={resetFilters}
            />

            {/* Result count */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 py-2">
                <p className="text-xs text-muted-foreground">
                    Showing{" "}
                    <strong className="text-foreground">
                        {sortedPorts.length}
                    </strong>
                    {" "}of{" "}
                    <strong className="text-foreground">
                        {statistics.total}
                    </strong>
                    {" "}ports
                </p>

                <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 rounded-full bg-emerald-500" />

                        {statistics.public} Public
                    </span>

                    <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 rounded-full bg-amber-500" />

                        {statistics.private} Private
                    </span>
                </div>
            </div>

            {/* Background refresh indicator */}
            {isFetching && !isLoading && (
                <div className="mb-1 h-0.5 shrink-0 overflow-hidden rounded-full bg-primary/10">
                    <div className="h-full w-1/3 animate-pulse rounded-full bg-primary" />
                </div>
            )}

            {/* API error */}
            {isError && (
                <div
                    role="alert"
                    className="mb-3 flex shrink-0 items-center gap-3 rounded-md border border-destructive/20 bg-destructive/5 p-3"
                >
                    <AlertCircle className="size-5 shrink-0 text-destructive" />

                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-destructive">
                            Failed to load ports
                        </p>

                        <p className="text-xs text-muted-foreground">
                            {getPortError(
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

            {/* Scrollable table */}
            {(!isError || ports.length > 0) && (
                <PortTable
                    ports={sortedPorts}
                    loading={isLoading}
                    sort={sort}
                    hasActiveFilters={hasActiveFilters}
                    hideMachineColumn={Boolean(machineId)}
                    onSort={handleSort}
                    onRename={setSelectedPort}
                />
            )}

            {/* Rename dialog */}
            <RenamePortDialog
                port={selectedPort}
                onClose={() => setSelectedPort(null)}
            />
        </div>
    );
}