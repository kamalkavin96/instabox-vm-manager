import {
    useMemo,
    useState,
} from "react";

import { skipToken } from "@reduxjs/toolkit/query";

import {
    Activity,
    AlertTriangle,
    KeyRound,
} from "lucide-react";

import {
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import {
    AppLoadingState,
} from "@/components/common/AppLoadingState";

import {
    AppErrorState,
} from "@/components/common/AppErrorState";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import {
    AppJsonViewer,
} from "@/components/common/AppJsonViewer";

import {
    useGetAivenPostgresMetricsQuery,
} from "../services/aivenPostgresApi";

import {
    isPostgresService,
} from "../utils/aivenPostgres.utils";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    parsePostgresMetrics,
} from "./postgresMetrics.utils";

import {
    PostgresMetricsToolbar,
} from "./components/PostgresMetricsToolbar";

import {
    PostgresMetricsSummary,
} from "./components/PostgresMetricsSummary";

import {
    PostgresMetricsGrid,
} from "./components/PostgresMetricsGrid";

import type {
    AivenPostgresMetricsPeriod,
} from "../types/aivenPostgres.types";

import type {
    AivenService,
} from "../../services/types/aivenService.types";

interface Props {
    service: AivenService;
    credentialId: number | null;
    disabled?: boolean;
}

export function PostgresMonitoringTab(
    props: Props,
) {

    if (!isPostgresService(props.service.serviceType)) {

        return (
            <AppEmptyState
                icon={Activity}
                title="Unsupported Service"
                description="This monitoring workspace is available only for PostgreSQL."
            />
        );
    }

    return (
        <MonitoringWorkspace
            key={`${props.service.id}:${props.credentialId ?? "local"}`}
            {...props}
        />
    );
}

function MonitoringWorkspace({
    service,
    credentialId,
    disabled = false,
}: Props) {

    const [period, setPeriod] =
        useState<AivenPostgresMetricsPeriod>("hour");

    const [pollingInterval, setPollingInterval] =
        useState(0);

    const canFetch =
        credentialId !== null && !disabled;

    const query = useGetAivenPostgresMetricsQuery(

        credentialId !== null && canFetch

            ? {
                credentialId,
                serviceId: service.id,
                period,
            }

            : skipToken,

        {
            pollingInterval: canFetch
                ? pollingInterval
                : 0,

            refetchOnMountOrArgChange: true,
        },
    );

    const response = query.currentData;

    const series = useMemo(
        () => parsePostgresMetrics(response?.metrics),
        [response?.metrics],
    );

    function handleRefresh() {

        if (
            !canFetch ||
            query.isUninitialized ||
            query.isFetching
        ) return;

        void query.refetch();
    }

    if (credentialId === null) {

        return (
            <AppEmptyState
                bordered
                icon={KeyRound}
                title="Credential Required"
                description="Select an Aiven credential to retrieve PostgreSQL monitoring metrics."
            />
        );
    }

    if (disabled) {

        return (
            <AppEmptyState
                bordered
                icon={Activity}
                title="Monitoring Unavailable"
                description="Monitoring is currently unavailable for this service."
            />
        );
    }

    return (
        <div className="space-y-4">

            {/* Header */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="space-y-1">

                    <h2 className="text-base font-semibold">
                        PostgreSQL Monitoring
                    </h2>

                    <p className="text-xs text-muted-foreground">
                        Performance metrics for {service.serviceName}.
                    </p>

                </div>

                {query.isFetching ? (

                    <AppStatusBadge
                        label="Fetching Metrics"
                        tone="loading"
                    />

                ) : query.isError ? (

                    <AppStatusBadge
                        label="Request Failed"
                        tone="error"
                    />

                ) : response?.metricsAvailable ? (

                    <AppStatusBadge
                        label="Metrics Available"
                        tone="success"
                    />

                ) : (

                    <AppStatusBadge
                        label="No Metrics"
                        tone="neutral"
                    />

                )}

            </div>

            {/* Toolbar */}

            <PostgresMetricsToolbar
                period={period}
                pollingInterval={pollingInterval}
                isFetching={query.isFetching}
                onPeriodChange={setPeriod}
                onPollingChange={setPollingInterval}
                onRefresh={handleRefresh}
            />

            {/* Loading */}

            {query.isFetching && !response && (

                <AppLoadingState
                    title="Loading PostgreSQL metrics..."
                    description="Retrieving historical performance information from Aiven."
                />

            )}

            {/* Error */}

            {query.isError && (

                <AppErrorState
                    title="Unable to retrieve PostgreSQL metrics"
                    description={
                        getAivenErrorMessage(query.error)
                    }
                    onRetry={handleRefresh}
                    isRetrying={query.isFetching}
                />

            )}

            {/* Metrics */}

            {response && (

                <>

                    <PostgresMetricsSummary
                        series={series}
                        fetchedAt={response.fetchedAt}
                        serviceName={service.serviceName}
                    />

                    {query.isError && (

                        <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">

                            <AlertTriangle className="size-4 shrink-0 text-amber-600" />

                            <p className="text-xs text-muted-foreground">
                                Showing previously fetched metrics.
                                The latest refresh failed.
                            </p>

                        </div>

                    )}

                    {!response.metricsAvailable ? (

                        <AppEmptyState
                            bordered
                            icon={Activity}
                            title="No metrics available"
                            description="The provider returned no monitoring metrics for the selected period."
                        />

                    ) : series.length === 0 ? (

                        <div className="space-y-3">

                            <AppEmptyState
                                bordered
                                icon={Activity}
                                title="Unsupported metric format"
                                description="Metrics were received, but no supported time-series data could be identified."
                            />

                            <AppJsonViewer
                                title="Provider Metrics Response"
                                data={response.metrics}
                                copyable={false}
                            />

                        </div>

                    ) : (

                        <PostgresMetricsGrid
                            key={period}
                            series={series}
                        />

                    )}

                </>

            )}

            <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">

                Metrics represent historical provider samples,
                not instantaneous database statistics.
                Automatic refresh retrieves the selected time range again.

            </div>

        </div>
    );
}