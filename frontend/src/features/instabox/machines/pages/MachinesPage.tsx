import { useMemo } from "react";

import { useSearchParams } from "react-router-dom";

import {
    Server,
    RefreshCw,
    AlertCircle,
    CirclePlay,
    CircleStop,
    CirclePause,
    Building2,
    X,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";
import AppCopyButton from "@/components/common/AppCopyButton";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import MachineTable from "../components/MachineTable";

import MachineFilters from
    "../components/filters/MachineFilters";

import MachineActiveFilters from
    "../components/filters/MachineActiveFilters";

import {
    useGetMachinesQuery,
} from "../services/machineApi";

import {
    useMachineFilters,
} from "../hooks/useMachineFilters";

import {
    normalizeMachineState,
} from "../utils/machineFilter.utils";

import type {
    Machine,
} from "../types/machine.types";


const EMPTY_MACHINES: Machine[] = [];


export default function MachinesPage() {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const selectedOrganizationId =
        searchParams.get("organizationId");


    /* =====================================================
       API Query
    ===================================================== */

    const {
        data,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetMachinesQuery(undefined, {

        refetchOnMountOrArgChange: true,

        refetchOnFocus: true,

        refetchOnReconnect: true,

    });


    const machines = Array.isArray(data)
        ? data
        : EMPTY_MACHINES;

    const invalidResponse =
        data !== undefined &&
        !Array.isArray(data);


    /* =====================================================
       Organization Scope
    ===================================================== */

    const scopedMachines = useMemo(() => {

        if (!selectedOrganizationId) {
            return machines;
        }

        return machines.filter(
            (machine) =>
                machine.organizationId ===
                selectedOrganizationId
        );

    }, [machines, selectedOrganizationId]);


    /* =====================================================
       Machine Filters
    ===================================================== */

    const {
        search,
        setSearch,

        filters,
        definitions,

        filteredMachines,

        activeFilters,

        toggleFilter,
        removeFilter,
        clearFilter,
        clearAllFilters,
    } = useMachineFilters(scopedMachines);


    /* =====================================================
       Statistics
    ===================================================== */

    const statistics = useMemo(() => {

        const result = {
            total: scopedMachines.length,
            running: 0,
            stopped: 0,
            suspended: 0,
            other: 0,
        };

        scopedMachines.forEach((machine) => {

            const state = normalizeMachineState(
                machine.state
            );

            switch (state) {

                case "running":
                    result.running++;
                    break;

                case "stopped":
                    result.stopped++;
                    break;

                case "suspended":
                    result.suspended++;
                    break;

                default:
                    result.other++;
            }

        });

        return result;

    }, [scopedMachines]);


    const statisticItems = [

        {
            label: "Total",
            value: statistics.total,
            icon: Server,
            state: null,
            className: `
                bg-blue-50 text-blue-700
                dark:bg-blue-950/50
                dark:text-blue-300
            `,
        },

        {
            label: "Running",
            value: statistics.running,
            icon: CirclePlay,
            state: "running",
            className: `
                bg-emerald-50 text-emerald-700
                dark:bg-emerald-950/50
                dark:text-emerald-300
            `,
        },

        {
            label: "Stopped",
            value: statistics.stopped,
            icon: CircleStop,
            state: "stopped",
            className: `
                bg-red-50 text-red-700
                dark:bg-red-950/50
                dark:text-red-300
            `,
        },

        {
            label: "Suspended",
            value: statistics.suspended,
            icon: CirclePause,
            state: "suspended",
            className: `
                bg-amber-50 text-amber-700
                dark:bg-amber-950/50
                dark:text-amber-300
            `,
        },

    ];


    /* =====================================================
       Event Handlers
    ===================================================== */

    const clearOrganizationFilter = () => {

        setSearchParams((previous) => {

            const next = new URLSearchParams(previous);

            next.delete("organizationId");

            return next;

        });

        clearFilter("organizationId");
    };


    const handleClearAllFilters = () => {

        clearAllFilters();

        clearOrganizationFilter();
    };


    /* =====================================================
       Page UI
    ===================================================== */

    return (

        <div className="min-w-0">

            {/* Page Header */}

            <AppPageHeader

                title="Virtual Machines"

                icon={
                    <Server className="
                        size-6 text-blue-600
                        dark:text-blue-400
                    " />
                }

                metadata={

                    <>

                        {statisticItems.map((item) => {

                            const Icon = item.icon;

                            const active = item.state
                                ? filters.state.includes(
                                    item.state
                                )
                                : filters.state.length === 0;

                            return (

                                <button
                                    key={item.label}
                                    type="button"
                                    aria-pressed={active}
                                    disabled={isLoading}
                                    title={
                                        item.state
                                            ? `Filter ${item.label} machines`
                                            : "Clear state filters"
                                    }
                                    onClick={() => {

                                        if (item.state) {

                                            toggleFilter(
                                                "state",
                                                item.state
                                            );

                                        } else {

                                            clearFilter("state");
                                        }
                                    }}
                                    className={cn(
                                        "inline-flex items-center",
                                        "gap-1.5 rounded-sm",
                                        "px-2 py-1",
                                        "transition-all",
                                        "hover:opacity-80",
                                        "focus-visible:outline-none",
                                        "focus-visible:ring-2",
                                        "focus-visible:ring-ring",

                                        item.className,

                                        active &&
                                        "ring-1 ring-current"
                                    )}
                                >

                                    <Icon className="size-3.5" />

                                    <span className="font-semibold">

                                        {isLoading
                                            ? "-"
                                            : item.value}

                                    </span>

                                    <span>

                                        {item.label}

                                    </span>

                                </button>

                            );

                        })}

                        {statistics.other > 0 && (

                            <span className="
                                inline-flex items-center
                                gap-1.5 rounded-sm
                                bg-muted px-2 py-1
                                text-muted-foreground
                            ">

                                <span className="font-semibold">

                                    {statistics.other}

                                </span>

                                Other

                            </span>

                        )}

                    </>

                }

                actions={

                    <Button
                        variant="outline"
                        disabled={isFetching}
                        onClick={() => void refetch()}
                    >

                        <RefreshCw
                            className={cn(
                                "size-4 text-blue-600",
                                "dark:text-blue-400",

                                isFetching &&
                                "animate-spin"
                            )}
                        />

                        Refresh

                    </Button>

                }

            />


            {/* Organization Scope */}

            {selectedOrganizationId && (

                <div className="
                    mb-4 flex flex-wrap items-center
                    justify-between gap-3
                    rounded-md border border-border
                    bg-muted/30 px-3 py-2
                ">

                    <div className="
                        flex min-w-0 flex-wrap
                        items-center gap-3
                    ">

                        <div className="
                            flex size-8 shrink-0
                            items-center justify-center
                            rounded-md border
                            border-blue-200 bg-blue-50
                            text-blue-600
                            dark:border-blue-900
                            dark:bg-blue-950/50
                            dark:text-blue-400
                        ">

                            <Building2 className="size-4" />

                        </div>

                        <div className="min-w-0">

                            <p className="
                                text-xs font-semibold
                            ">

                                Organization Filter

                            </p>

                            <div className="
                                flex min-w-0 items-center gap-1
                            ">

                                <span
                                    title={selectedOrganizationId}
                                    className="
                                        max-w-[300px] truncate
                                        select-text font-mono
                                        text-[11px]
                                        text-muted-foreground
                                    "
                                >

                                    {selectedOrganizationId}

                                </span>

                                <AppCopyButton
                                    value={selectedOrganizationId}
                                    label="Organization ID"
                                />

                            </div>

                        </div>

                        <div className="
                            hidden items-center gap-1.5
                            border-l border-border pl-3
                            text-xs text-muted-foreground
                            sm:flex
                        ">

                            <Server className="size-3.5" />

                            <span className="
                                font-semibold text-foreground
                            ">

                                {isLoading
                                    ? "-"
                                    : statistics.total}

                            </span>

                            Machines

                        </div>

                    </div>

                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={clearOrganizationFilter}
                        className="text-muted-foreground"
                    >

                        <X className="size-3.5" />

                        Clear Filter

                    </Button>

                </div>

            )}


            {/* Filter Toolbar */}

            <div className="mb-4 space-y-3">

                <MachineFilters

                    search={search}

                    onSearchChange={setSearch}

                    filters={filters}

                    definitions={definitions.filter(
                        (definition) =>
                            !selectedOrganizationId ||
                            definition.key !== "organizationId"
                    )}

                    onToggleFilter={toggleFilter}

                    onClearFilter={clearFilter}

                    onClearAll={handleClearAllFilters}

                />


                {/* Active Filter Chips */}

                <MachineActiveFilters

                    filters={activeFilters}

                    onRemove={removeFilter}

                />


                {/* Result Count */}

                <div className="
                    flex flex-wrap items-center
                    justify-between gap-2
                    text-xs text-muted-foreground
                ">

                    <div className="
                        flex flex-wrap items-center gap-1
                    ">

                        Showing

                        <span className="
                            font-semibold text-primary
                        ">

                            {isLoading
                                ? "-"
                                : filteredMachines.length}

                        </span>

                        of

                        <span className="
                            font-semibold text-foreground
                        ">

                            {isLoading
                                ? "-"
                                : statistics.total}

                        </span>

                        machines

                    </div>

                    {isFetching && !isLoading && (

                        <span className="
                            flex items-center gap-1.5
                        ">

                            <RefreshCw className="
                                size-3 animate-spin
                            " />

                            Refreshing...

                        </span>

                    )}

                </div>

            </div>


            {/* Error State */}

            {(isError || invalidResponse) && (

                <div className="
                    mb-4 flex flex-wrap items-center gap-3
                    rounded-md border border-red-200
                    bg-red-50 p-4
                    dark:border-red-900
                    dark:bg-red-950/30
                ">

                    <AlertCircle className="
                        size-5 text-red-600
                        dark:text-red-400
                    " />

                    <div className="min-w-0 flex-1">

                        <p className="
                            font-semibold text-red-700
                            dark:text-red-300
                        ">

                            Failed to load machines

                        </p>

                        <p className="
                            text-xs text-muted-foreground
                        ">

                            {invalidResponse

                                ? "The API response is not a machine array."

                                : "Check the backend connection and try again."

                            }

                        </p>

                    </div>

                    <Button
                        variant="outline"
                        disabled={isFetching}
                        onClick={() => void refetch()}
                    >

                        Retry

                    </Button>

                </div>

            )}


            {/* Machine Table */}

            {(!(isError || invalidResponse) ||
                machines.length > 0) && (

                <MachineTable

                    machines={filteredMachines}

                    loading={isLoading}

                />

            )}

        </div>

    );
}