import { useMemo, useState } from "react";

import { useSearchParams } from "react-router-dom";

import {
    Server,
    RefreshCw,
    Search,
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

import { useGetMachinesQuery } from "../services/machineApi";

import { isMachineRunning } from "../utils/machine.utils";

import type { Machine } from "../types/machine.types";

const EMPTY_MACHINES: Machine[] = [];

export default function MachinesPage() {

    const [search, setSearch] = useState("");

    const [searchParams, setSearchParams] = useSearchParams();

    // Organization filter from URL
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
        refetchOnFocus: true,
        refetchOnReconnect: true,
    });

    // Safely handle invalid API responses.
    const machines = Array.isArray(data)
        ? data
        : EMPTY_MACHINES;

    const invalidResponse =
        data !== undefined && !Array.isArray(data);


    /* =====================================================
       Organization Filter
    ===================================================== */

    const scopedMachines = useMemo(() => {

        if (!selectedOrganizationId) {
            return machines;
        }

        return machines.filter(
            (machine) =>
                machine.organizationId === selectedOrganizationId
        );

    }, [machines, selectedOrganizationId]);


    /* =====================================================
       Machine Statistics
    ===================================================== */

    const statistics = useMemo(() => {

        return {

            total: scopedMachines.length,

            running: scopedMachines.filter(
                (machine) =>
                    isMachineRunning(machine.state)
            ).length,

            stopped: scopedMachines.filter(
                (machine) =>
                    machine.state?.toLowerCase() === "stopped"
            ).length,

            suspended: scopedMachines.filter(
                (machine) =>
                    ["suspended", "paused"].includes(
                        machine.state?.toLowerCase() ?? ""
                    )
            ).length,

        };

    }, [scopedMachines]);


    /* =====================================================
       Search Filter
    ===================================================== */

    const filteredMachines = useMemo(() => {

        const query = search.trim().toLowerCase();

        if (!query) {
            return scopedMachines;
        }

        return scopedMachines.filter((machine) =>

            [
                machine.id,
                machine.name,
                machine.machineId,
                machine.state,
                machine.desiredState,
                machine.templateId,
                machine.organizationId,
            ].some((value) =>

                String(value ?? "")
                    .toLowerCase()
                    .includes(query)

            )

        );

    }, [scopedMachines, search]);


    /* =====================================================
       Event Handlers
    ===================================================== */

    const clearOrganizationFilter = () => {

        setSearchParams((previous) => {

            const next = new URLSearchParams(previous);

            next.delete("organizationId");

            return next;

        });

    };

    const clearSearch = () => {
        setSearch("");
    };

    const clearAllFilters = () => {

        setSearch("");

        clearOrganizationFilter();

    };


    /* =====================================================
       Page UI
    ===================================================== */

    return (

        <div className="min-w-0">

            {/* =============================================
                Page Header
            ============================================= */}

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

                        {/* Total Machines */}

                        <div className="
                            inline-flex items-center gap-1.5
                            rounded-sm bg-blue-50 px-2 py-1
                            text-blue-700
                            dark:bg-blue-950/50
                            dark:text-blue-300
                        ">

                            <Server className="size-3.5" />

                            <span className="font-semibold">
                                {isLoading ? "-" : statistics.total}
                            </span>

                            <span>Total</span>

                        </div>


                        {/* Running Machines */}

                        <div className="
                            inline-flex items-center gap-1.5
                            rounded-sm bg-emerald-50 px-2 py-1
                            text-emerald-700
                            dark:bg-emerald-950/50
                            dark:text-emerald-300
                        ">

                            <CirclePlay className="size-3.5" />

                            <span className="font-semibold">
                                {isLoading ? "-" : statistics.running}
                            </span>

                            <span>Running</span>

                        </div>


                        {/* Stopped Machines */}

                        <div className="
                            inline-flex items-center gap-1.5
                            rounded-sm bg-red-50 px-2 py-1
                            text-red-700
                            dark:bg-red-950/50
                            dark:text-red-300
                        ">

                            <CircleStop className="size-3.5" />

                            <span className="font-semibold">
                                {isLoading ? "-" : statistics.stopped}
                            </span>

                            <span>Stopped</span>

                        </div>


                        {/* Suspended Machines */}

                        <div className="
                            inline-flex items-center gap-1.5
                            rounded-sm bg-amber-50 px-2 py-1
                            text-amber-700
                            dark:bg-amber-950/50
                            dark:text-amber-300
                        ">

                            <CirclePause className="size-3.5" />

                            <span className="font-semibold">
                                {isLoading ? "-" : statistics.suspended}
                            </span>

                            <span>Suspended</span>

                        </div>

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
                                "size-4 text-blue-600 dark:text-blue-400",
                                isFetching && "animate-spin"
                            )}
                        />

                        Refresh

                    </Button>

                }

            />


            {/* =============================================
                Active Organization Filter
            ============================================= */}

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

                        {/* Organization Icon */}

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


                        {/* Organization Information */}

                        <div className="min-w-0">

                            <p className="
                                text-xs font-semibold
                                text-foreground
                            ">

                                Organization Filter

                            </p>

                            <div className="
                                flex min-w-0
                                items-center gap-1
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


                        {/* Organization Machine Count */}

                        <div className="
                            hidden items-center gap-1.5
                            border-l border-border pl-3
                            text-xs text-muted-foreground
                            sm:flex
                        ">

                            <Server className="size-3.5" />

                            <span className="font-semibold text-foreground">

                                {isLoading ? "-" : statistics.total}

                            </span>

                            Machines

                        </div>

                    </div>


                    {/* Clear Organization Filter */}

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


            {/* =============================================
                Search Toolbar
            ============================================= */}

            <div className="
                mb-4 flex flex-wrap items-center
                justify-between gap-3
            ">

                <div className="
                    flex w-full flex-wrap
                    items-center gap-2 sm:w-auto
                ">

                    {/* Search Input */}

                    <div className="
                        relative w-full
                        sm:w-80
                    ">

                        <Search className="
                            absolute left-3 top-1/2
                            size-4 -translate-y-1/2
                            text-blue-600
                            dark:text-blue-400
                        " />

                        <input
                            type="text"
                            aria-label="Search machines"
                            placeholder="Search machines..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            className="
                                h-9 w-full rounded-md
                                border border-input bg-background
                                pl-9 pr-9 text-sm
                                outline-none transition-colors
                                focus:border-primary
                                focus:ring-2 focus:ring-primary/20
                            "
                        />

                        {search && (

                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={clearSearch}
                                className="
                                    absolute right-3 top-1/2
                                    -translate-y-1/2
                                    text-muted-foreground
                                    hover:text-foreground
                                "
                            >

                                <X className="size-4" />

                            </button>

                        )}

                    </div>


                    {/* Clear All Filters */}

                    {(search || selectedOrganizationId) && (

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={clearAllFilters}
                            className="text-muted-foreground"
                        >

                            Clear All

                        </Button>

                    )}

                </div>


                {/* Result Count */}

                <div className="
                    flex flex-wrap items-center gap-1
                    text-xs text-muted-foreground
                ">

                    Showing

                    <span className="
                        font-semibold text-blue-600
                        dark:text-blue-400
                    ">

                        {isLoading ? "-" : filteredMachines.length}

                    </span>

                    of

                    <span className="font-semibold text-foreground">

                        {isLoading ? "-" : statistics.total}

                    </span>

                    machines

                    {selectedOrganizationId && (

                        <span className="text-muted-foreground">

                            in selected organization

                        </span>

                    )}

                </div>

            </div>


            {/* =============================================
                Error State
            ============================================= */}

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

                        <p className="text-xs text-muted-foreground">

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


            {/* =============================================
                Machine Table
            ============================================= */}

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