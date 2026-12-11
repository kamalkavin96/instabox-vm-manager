import { useMemo } from "react";

import {
    Server,
    Activity,
    CirclePause,
    Layers3,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import {
    useGetAivenServicesQuery,
} from "../services/aivenServiceApi";

import {
    ServiceStatCard,
} from "../components/ServiceStatCard";

import {
    ServiceTable,
} from "../components/ServiceTable";

import type {
    AivenService,
} from "../types/aivenService.types";


const EMPTY_SERVICES: AivenService[] = [];


export default function ServicesPage() {

    const {
        currentData,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenServicesQuery();

    const services = currentData ?? EMPTY_SERVICES;


    const statistics = useMemo(() => {

        const running = services.filter(
            (service) =>
                service.state?.toUpperCase() === "RUNNING",
        ).length;

        return {

            total: services.length,

            running,

            otherStates: services.length - running,

            types: new Set(
                services
                    .map((service) => service.serviceType)
                    .filter(Boolean),
            ).size,
        };

    }, [services]);


    return (
        <div className="space-y-4">

            <AppPageHeader
                title="Services"
                breadcrumb="Aiven / Services"
                icon={<Server className="size-5" />}
            />


            {/* STATISTICS */}

            {(!isError || currentData !== undefined) && (

                <div className="
                    grid grid-cols-1 gap-3
                    sm:grid-cols-2 xl:grid-cols-4
                ">

                    <ServiceStatCard
                        title="Total Services"
                        value={statistics.total}
                        icon={Server}
                        loading={isLoading}
                        iconClassName="
                            bg-blue-500/10
                            text-blue-700 dark:text-blue-400
                        "
                    />

                    <ServiceStatCard
                        title="Running"
                        value={statistics.running}
                        icon={Activity}
                        loading={isLoading}
                        iconClassName="
                            bg-green-500/10
                            text-green-700 dark:text-green-400
                        "
                    />

                    <ServiceStatCard
                        title="Other States"
                        value={statistics.otherStates}
                        icon={CirclePause}
                        loading={isLoading}
                        iconClassName="
                            bg-amber-500/10
                            text-amber-700 dark:text-amber-400
                        "
                    />

                    <ServiceStatCard
                        title="Service Types"
                        value={statistics.types}
                        icon={Layers3}
                        loading={isLoading}
                        iconClassName="
                            bg-violet-500/10
                            text-violet-700 dark:text-violet-400
                        "
                    />

                </div>

            )}


            {/* REUSABLE SERVICES TABLE */}

            <ServiceTable
                services={services}
                isLoading={isLoading}
                isFetching={isFetching}
                isError={isError}
                error={error}
                onRefresh={() => refetch()}
                showProject={true}
                showOrganization={false}
            />

        </div>
    );
}