import { useMemo, useState } from "react";

import {
    ALL_MACHINES,
    DEFAULT_DOCKER_FILTERS,
} from "../constants/docker.constants";

import type {
    DockerFleet,
    DockerFiltersState,
    DockerResourceType,
} from "../types/docker.types";

import {
    filterDockerResources,
    matchesContainerState,
    scopeDockerFleet,
} from "../utils/docker.utils";

export function useDockerFilters(
    fleet: DockerFleet,
    fixedMachineId?: string
) {

    const [activeTab, setActiveTab] =
        useState<DockerResourceType>("containers");

    const [filters, setFilters] =
        useState<DockerFiltersState>(
            DEFAULT_DOCKER_FILTERS
        );

    const selectedMachineId =
        fixedMachineId ||
        (
            filters.selectedMachine !== ALL_MACHINES
                ? filters.selectedMachine
                : undefined
        );

    // Machine-level filtering

    const scopedFleet = useMemo(
        () => scopeDockerFleet(
            fleet,
            selectedMachineId
        ),
        [fleet, selectedMachineId]
    );

    // Search and state filtering

    const filteredFleet = useMemo<DockerFleet>(() => ({

        containers: filterDockerResources(
            scopedFleet.containers,
            filters.searchQuery
        ).filter((container) =>
            matchesContainerState(
                container,
                filters.stateFilter
            )
        ),

        images: filterDockerResources(
            scopedFleet.images,
            filters.searchQuery
        ),

        volumes: filterDockerResources(
            scopedFleet.volumes,
            filters.searchQuery
        ),

        networks: filterDockerResources(
            scopedFleet.networks,
            filters.searchQuery
        ),

        ports: filterDockerResources(
            scopedFleet.ports,
            filters.searchQuery
        ),

    }), [
        scopedFleet,
        filters.searchQuery,
        filters.stateFilter,
    ]);

    // Resource counts

    const counts = useMemo(() => ({

        containers: scopedFleet.containers.length,

        images: scopedFleet.images.length,

        volumes: scopedFleet.volumes.length,

        networks: scopedFleet.networks.length,

        ports: scopedFleet.ports.length,

    }), [scopedFleet]);

    const hasActiveFilters =
        Boolean(filters.searchQuery.trim()) ||

        (
            !fixedMachineId &&
            filters.selectedMachine !== ALL_MACHINES
        ) ||

        (
            activeTab === "containers" &&
            filters.stateFilter !== "ALL"
        );

    function updateFilter<
        K extends keyof DockerFiltersState
    >(
        key: K,
        value: DockerFiltersState[K]
    ) {

        setFilters((previous) => ({
            ...previous,
            [key]: value,
        }));
    }

    function changeTab(
        tab: DockerResourceType
    ) {

        setActiveTab(tab);

        setFilters((previous) => ({
            ...previous,
            stateFilter: "ALL",
        }));
    }

    function resetFilters() {
        setFilters(DEFAULT_DOCKER_FILTERS);
    }

    return {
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
    };
}