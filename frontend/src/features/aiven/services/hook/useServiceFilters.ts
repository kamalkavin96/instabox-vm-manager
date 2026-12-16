import { useMemo, useState } from "react";

import type { AivenService } from "../types/aivenService.types";
import type {
    AccountOrganizationMapping,
} from "../services/aivenServiceApi";

export interface ServiceFilterValues {
    search: string;
    account: string;
    organization: string;
    project: string;
    serviceType: string;
    state: string;
    cloud: string;
    plan: string;
}

export type ServiceFilterKey = keyof ServiceFilterValues;

export const DEFAULT_SERVICE_FILTERS: ServiceFilterValues = {
    search: "",
    account: "",
    organization: "",
    project: "",
    serviceType: "",
    state: "",
    cloud: "",
    plan: "",
};

function uniqueValues(
    values: (string | null | undefined)[],
): string[] {
    return [...new Set(
        values.filter((value): value is string => Boolean(value))
    )].sort((a, b) => a.localeCompare(b));
}

export function useServiceFilters(
    services: AivenService[],
    mappings: AccountOrganizationMapping[],
) {
    const [filters, setFilters] = useState<ServiceFilterValues>(
        DEFAULT_SERVICE_FILTERS,
    );

    // Account -> Organization lookup

    const accountOrganizationMap = useMemo(() => {
        const map = new Map<string, Set<string>>();

        for (const mapping of mappings) {
            if (!map.has(mapping.userId)) {
                map.set(mapping.userId, new Set());
            }

            map.get(mapping.userId)!.add(mapping.organizationId);
        }

        return map;
    }, [mappings]);

    // Account-scoped services

    const accountServices = useMemo(() => {
        if (!filters.account) return services;

        const organizations =
            accountOrganizationMap.get(filters.account);

        return services.filter(service =>
            organizations?.has(service.organizationId),
        );
    }, [services, filters.account, accountOrganizationMap]);

    // Organization-scoped services

    const organizationServices = useMemo(() => {
        if (!filters.organization) return accountServices;

        return accountServices.filter(service =>
            service.organizationId === filters.organization,
        );
    }, [accountServices, filters.organization]);

    // Project-scoped services

    const projectServices = useMemo(() => {
        if (!filters.project) return organizationServices;

        return organizationServices.filter(service =>
            service.projectId === filters.project,
        );
    }, [organizationServices, filters.project]);

    // Available filter options

    const options = useMemo(() => ({
        organizations: uniqueValues(
            accountServices.map(service => service.organizationId),
        ),

        projects: uniqueValues(
            organizationServices.map(service => service.projectId),
        ),

        serviceTypes: uniqueValues(
            projectServices.map(service => service.serviceType),
        ),

        states: uniqueValues(
            projectServices.map(service => service.state || "UNKNOWN"),
        ),

        clouds: uniqueValues(
            projectServices.map(service => service.cloudName),
        ),

        plans: uniqueValues(
            projectServices.map(service => service.plan),
        ),
    }), [accountServices, organizationServices, projectServices]);

    // Final filtered services

    const filteredServices = useMemo(() => {
        const keyword = filters.search.trim().toLowerCase();

        return projectServices.filter(service => {
            if (
                filters.serviceType &&
                service.serviceType !== filters.serviceType
            ) return false;

            if (
                filters.state &&
                (service.state || "UNKNOWN") !== filters.state
            ) return false;

            if (
                filters.cloud &&
                service.cloudName !== filters.cloud
            ) return false;

            if (
                filters.plan &&
                service.plan !== filters.plan
            ) return false;

            if (!keyword) return true;

            return [
                service.serviceName,
                service.serviceType,
                service.serviceTypeDescription,
                service.serviceVersion,
                service.organizationId,
                service.projectId,
                service.state,
                service.plan,
                service.cloudName,
                service.cloudDescription,
                service.host,
                service.port?.toString(),
            ].some(value =>
                value?.toLowerCase().includes(keyword),
            );
        });
    }, [projectServices, filters]);

    // Dependent filter handling

    function updateFilter(
        key: ServiceFilterKey,
        value: string,
    ) {
        setFilters(previous => {
            const next = {
                ...previous,
                [key]: value,
            };

            if (key === "account") {
                next.organization = "";
                next.project = "";
            }

            if (key === "organization") {
                next.project = "";
            }

            if (
                key === "account" ||
                key === "organization" ||
                key === "project"
            ) {
                next.serviceType = "";
                next.state = "";
                next.cloud = "";
                next.plan = "";
            }

            return next;
        });
    }

    function resetFilters() {
        setFilters(DEFAULT_SERVICE_FILTERS);
    }

    const activeFilterCount = Object.entries(filters)
        .filter(([key, value]) =>
            key !== "search" && Boolean(value),
        ).length;

    const hasFilters =
        activeFilterCount > 0 || Boolean(filters.search.trim());

    return {
        filters,
        options,
        filteredServices,
        updateFilter,
        resetFilters,
        activeFilterCount,
        hasFilters,
    };
}