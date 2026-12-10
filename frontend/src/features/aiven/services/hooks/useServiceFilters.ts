import { useMemo, useState } from "react";

import type {
    AivenService,
} from "../types/aivenService.types";

import {
    matchesServiceSearch,
    normalizeServiceState,
    normalizeServiceType,
} from "../utils/aivenService.utils";


export interface ServiceFilterValues {
    search: string;
    serviceType: string;
    state: string;
    organizationId: string;
    projectId: string;
    cloudName: string;
}


export interface ServiceFilterOption {
    label: string;
    value: string;
}


const INITIAL_FILTERS: ServiceFilterValues = {
    search: "",
    serviceType: "",
    state: "",
    organizationId: "",
    projectId: "",
    cloudName: "",
};


function createOptions(
    values: (string | null | undefined)[],
): ServiceFilterOption[] {

    return [...new Set(
        values.filter(
            (value): value is string => Boolean(value),
        ),
    )]
        .sort((a, b) => a.localeCompare(b))
        .map((value) => ({
            label: value,
            value,
        }));
}


export function useServiceFilters(
    services: readonly AivenService[],
    fixedServiceType?: string,
) {

    const [filters, setFilters] =
        useState<ServiceFilterValues>(INITIAL_FILTERS);

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(12);


    const scopedServices = useMemo(() => {

        if (!fixedServiceType) return services;

        return services.filter(
            (service) =>
                normalizeServiceType(service.serviceType) ===
                normalizeServiceType(fixedServiceType),
        );

    }, [services, fixedServiceType]);


    const options = useMemo(() => {

        const organizationServices =
            filters.organizationId

                ? scopedServices.filter(
                    (service) =>
                        service.organizationId ===
                        filters.organizationId,
                )

                : scopedServices;

        return {

            serviceTypes: createOptions(
                scopedServices.map(
                    (service) => normalizeServiceType(
                        service.serviceType,
                    ),
                ),
            ),

            states: createOptions(
                scopedServices.map(
                    (service) => normalizeServiceState(
                        service.state,
                    ),
                ),
            ),

            organizations: createOptions(
                scopedServices.map(
                    (service) => service.organizationId,
                ),
            ),

            projects: createOptions(
                organizationServices.map(
                    (service) => service.projectId,
                ),
            ),

            clouds: createOptions(
                scopedServices.map(
                    (service) => service.cloudName,
                ),
            ),

        };

    }, [scopedServices, filters.organizationId]);


    const filteredServices = useMemo(() => {

        return scopedServices.filter((service) => {

            if (
                filters.serviceType &&
                normalizeServiceType(service.serviceType) !==
                filters.serviceType
            ) return false;

            if (
                filters.state &&
                normalizeServiceState(service.state) !==
                filters.state
            ) return false;

            if (
                filters.organizationId &&
                service.organizationId !== filters.organizationId
            ) return false;

            if (
                filters.projectId &&
                service.projectId !== filters.projectId
            ) return false;

            if (
                filters.cloudName &&
                service.cloudName !== filters.cloudName
            ) return false;

            return matchesServiceSearch(
                service,
                filters.search,
            );

        });

    }, [scopedServices, filters]);


    const totalItems = filteredServices.length;

    const totalPages = Math.max(
        1,
        Math.ceil(totalItems / pageSize),
    );

    const currentPage = Math.min(page, totalPages);


    const visibleServices = useMemo(() => {

        const start = (currentPage - 1) * pageSize;

        return filteredServices.slice(
            start,
            start + pageSize,
        );

    }, [filteredServices, currentPage, pageSize]);


    function updateFilter<
        K extends keyof ServiceFilterValues
    >(
        key: K,
        value: ServiceFilterValues[K],
    ) {

        setFilters((previous) => ({

            ...previous,

            [key]: value,

            ...(key === "organizationId"
                ? { projectId: "" }
                : {}),

        }));

        setPage(1);
    }


    function resetFilters() {

        setFilters(INITIAL_FILTERS);

        setPage(1);
    }


    function changePageSize(value: number) {

        if (!Number.isInteger(value) || value <= 0) return;

        setPageSize(value);

        setPage(1);
    }


    const hasActiveFilters =
        Object.values(filters).some(Boolean);


    return {

        filters,

        options,

        filteredServices,

        visibleServices,

        totalItems,

        totalPages,

        page: currentPage,

        pageSize,

        hasActiveFilters,

        updateFilter,

        resetFilters,

        setPage,

        setPageSize: changePageSize,

    };
}