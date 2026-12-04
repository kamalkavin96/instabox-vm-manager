import { useMemo, useState } from "react";

import type {
    MachinePort,
    PortFiltersState,
    PortSort,
    PortSortField,
} from "../types/port.types";

import {
    DEFAULT_PORT_FILTERS,
    DEFAULT_PORT_SORT,
    buildPortFilterOptions,
    filterPorts,
    sortPorts,
} from "../utils/port.utils";

export function usePortFilters(ports: MachinePort[]) {
    const [filters, setFilters] =
        useState<PortFiltersState>(DEFAULT_PORT_FILTERS);

    const [sort, setSort] =
        useState<PortSort>(DEFAULT_PORT_SORT);

    const options = useMemo(
        () => buildPortFilterOptions(ports),
        [ports]
    );

    const filteredPorts = useMemo(
        () => filterPorts(ports, filters),
        [ports, filters]
    );

    const sortedPorts = useMemo(
        () => sortPorts(filteredPorts, sort),
        [filteredPorts, sort]
    );

    const hasActiveFilters =
        Boolean(filters.searchQuery.trim()) ||
        filters.searchField !== "ALL" ||
        filters.machines.length > 0 ||
        filters.protocols.length > 0 ||
        filters.accesses.length > 0 ||
        filters.includePorts.length > 0 ||
        filters.excludePorts.length > 0 ||
        Boolean(filters.urlKeyword.trim());

    function updateFilter<K extends keyof PortFiltersState>(
        key: K,
        value: PortFiltersState[K]
    ) {
        setFilters((previous) => ({
            ...previous,
            [key]: value,
        }));
    }

    function resetFilters() {
        setFilters(DEFAULT_PORT_FILTERS);
    }

    function handleSort(field: PortSortField) {
        setSort((previous) => ({
            field,
            direction:
                previous.field === field &&
                previous.direction === "asc"
                    ? "desc"
                    : "asc",
        }));
    }

    return {
        filters,
        options,
        sort,
        sortedPorts,
        hasActiveFilters,
        updateFilter,
        resetFilters,
        handleSort,
    };
}