import { useMemo } from "react";

import {
    Server,
    RefreshCw,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";
import { Button } from "@/components/ui/button";

import {
    useGetAivenServicesQuery,
    useGetAivenAccountOrganizationMappingsQuery,
} from "../services/aivenServiceApi";

import {
    useGetAivenAccountsQuery,
} from "../../accounts/services/aivenAccountApi";

import { ServiceHeaderMetrics } from "../components/ServiceHeaderMetrics";
import { ServiceFilters } from "../components/ServiceFilters";
import { ServiceTable } from "../components/ServiceTable";



import type { AivenService } from "../types/aivenService.types";

import type {
    AccountOrganizationMapping,
} from "../services/aivenServiceApi";
import { useServiceFilters } from "../hook/useServiceFilters";

const EMPTY_SERVICES: AivenService[] = [];

const EMPTY_MAPPINGS: AccountOrganizationMapping[] = [];

export default function ServicesPage() {

    // Queries

    const servicesQuery = useGetAivenServicesQuery();

    const accountsQuery = useGetAivenAccountsQuery();

    const mappingsQuery =
        useGetAivenAccountOrganizationMappingsQuery();

    const services =
        servicesQuery.currentData ?? EMPTY_SERVICES;

    const mappings =
        mappingsQuery.currentData ?? EMPTY_MAPPINGS;

    // Filter state

    const {
        filters,
        options,
        filteredServices,
        updateFilter,
        resetFilters,
        activeFilterCount,
        hasFilters,
    } = useServiceFilters(services, mappings);

    // Header statistics

    const statistics = useMemo(() => {
        const running = services.filter(
            service => service.state?.toUpperCase() === "RUNNING",
        ).length;

        return {
            total: services.length,
            running,
            otherStates: services.length - running,
            types: new Set(
                services
                    .map(service => service.serviceType)
                    .filter(Boolean),
            ).size,
        };
    }, [services]);

    // Account options

    const accountOptions = useMemo(() => {
        return (accountsQuery.currentData ?? [])
            .map(account => ({
                value: account.userId,
                label:
                    account.realName ||
                    account.email ||
                    account.userId,
            }))
            .sort((a, b) => a.label.localeCompare(b.label));
    }, [accountsQuery.currentData]);

    // Organization options

    const organizationOptions = useMemo(() =>
        options.organizations.map(organizationId => ({
            value: organizationId,
            label: organizationId,
        })),
    [options.organizations]);

    // Project options

    const projectOptions = useMemo(() =>
        options.projects.map(projectId => ({
            value: projectId,
            label: projectId,
        })),
    [options.projects]);

    const accountsUnavailable =
        accountsQuery.isError || mappingsQuery.isError;

    const isRefreshing =
        servicesQuery.isFetching ||
        accountsQuery.isFetching ||
        mappingsQuery.isFetching;

    // Refresh local data

    function handleRefresh() {
        if (isRefreshing) return;

        void Promise.allSettled([
            servicesQuery.refetch(),
            accountsQuery.refetch(),
            mappingsQuery.refetch(),
        ]);
    }

    // Reset table pagination when filters change

    const tableKey = JSON.stringify(filters);

    return (
        <div className="space-y-3">

            {/* PAGE HEADER */}

            <AppPageHeader
                title="Services"
                // breadcrumb="Aiven / Services"
                icon={<Server className="size-5" />}

                metadata={
                    (!servicesQuery.isError ||
                        servicesQuery.currentData !== undefined) && (
                        <ServiceHeaderMetrics
                            total={statistics.total}
                            running={statistics.running}
                            otherStates={statistics.otherStates}
                            types={statistics.types}
                            loading={servicesQuery.isLoading}
                        />
                    )
                }

                actions={
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-8"
                        disabled={isRefreshing}
                        onClick={handleRefresh}
                    >
                        <RefreshCw className={`size-3.5 ${
                            isRefreshing ? "animate-spin" : ""
                        }`} />

                        {isRefreshing ? "Refreshing..." : "Refresh"}
                    </Button>
                }
            />

            {/* FILTER PANEL */}

            <ServiceFilters
                filters={filters}

                accounts={accountOptions}
                organizations={organizationOptions}
                projects={projectOptions}

                serviceTypes={options.serviceTypes}
                states={options.states}
                clouds={options.clouds}
                plans={options.plans}

                totalCount={services.length}
                filteredCount={filteredServices.length}

                activeFilterCount={activeFilterCount}
                hasFilters={hasFilters}

                loading={servicesQuery.isLoading}

                accountsUnavailable={
                    accountsUnavailable ||
                    accountsQuery.isLoading ||
                    mappingsQuery.isLoading
                }

                onChange={updateFilter}
                onReset={resetFilters}
            />

            {/* SERVICES TABLE */}

            <ServiceTable
                key={tableKey}
                services={filteredServices}

                isLoading={servicesQuery.isLoading}
                isFetching={servicesQuery.isFetching}
                isError={servicesQuery.isError}
                error={servicesQuery.error}

                onRefresh={() => servicesQuery.refetch()}

                showProject={true}
                showOrganization={false}
                showToolbar={false}

                externalFiltersActive={hasFilters}
                onClearExternalFilters={resetFilters}
            />

        </div>
    );
}