import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import type { Machine } from "../types/machine.types";

import {
    DEFAULT_MACHINE_FILTERS,
} from "../types/machineFilter.types";

import type {
    MachineFilters,
    MachineFilterKey,
    MachineActiveFilter,
} from "../types/machineFilter.types";

import {
    applyMachineFilters,
    buildMachineFilterDefinitions,
    formatMachineFilterLabel,
} from "../utils/machineFilter.utils";


export function useMachineFilters(
    machines: Machine[]
) {

    const [search, setSearch] = useState("");

    const [filters, setFilters] =
        useState<MachineFilters>(
            DEFAULT_MACHINE_FILTERS
        );

    const [now, setNow] = useState(Date.now);

    // Refresh time-dependent cooldown filters.

    useEffect(() => {

        const timer = window.setInterval(() => {
            setNow(Date.now());
        }, 15000);

        return () => window.clearInterval(timer);

    }, []);


    const definitions = useMemo(() => {

        return buildMachineFilterDefinitions(
            machines,
            now
        );

    }, [machines, now]);


    const filteredMachines = useMemo(() => {

        return applyMachineFilters(
            machines,
            filters,
            search,
            now
        );

    }, [machines, filters, search, now]);


    const toggleFilter = useCallback((
        key: MachineFilterKey,
        value: string
    ) => {

        setFilters((previous) => {

            const selected = previous[key];

            return {
                ...previous,

                [key]: selected.includes(value)
                    ? selected.filter(
                        (item) => item !== value
                    )
                    : [...selected, value],
            };
        });

    }, []);


    const setFilter = useCallback((
        key: MachineFilterKey,
        values: string[]
    ) => {

        setFilters((previous) => ({
            ...previous,
            [key]: values,
        }));

    }, []);


    const removeFilter = useCallback((
        key: MachineFilterKey,
        value: string
    ) => {

        setFilters((previous) => ({
            ...previous,

            [key]: previous[key].filter(
                (item) => item !== value
            ),
        }));

    }, []);


    const clearFilter = useCallback((
        key: MachineFilterKey
    ) => {

        setFilters((previous) => ({
            ...previous,
            [key]: [],
        }));

    }, []);


    const clearSearch = useCallback(() => {

        setSearch("");

    }, []);


    const clearAllFilters = useCallback(() => {

        setSearch("");

        setFilters(DEFAULT_MACHINE_FILTERS);

    }, []);


    const activeFilters = useMemo<
        MachineActiveFilter[]
    >(() => {

        return definitions.flatMap((definition) =>

            filters[definition.key].map((value) => ({

                key: definition.key,

                category: definition.label,

                value,

                label: formatMachineFilterLabel(
                    definition.key,
                    value
                ),

            }))

        );

    }, [definitions, filters]);


    const activeFilterCount =
        activeFilters.length;


    return {

        search,
        setSearch,
        clearSearch,

        filters,
        definitions,

        filteredMachines,

        activeFilters,
        activeFilterCount,

        hasActiveFilters:
            activeFilterCount > 0 ||
            search.trim().length > 0,

        toggleFilter,
        setFilter,
        removeFilter,
        clearFilter,
        clearAllFilters,
    };
}