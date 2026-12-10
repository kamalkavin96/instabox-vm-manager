import type { ReactNode } from "react";

import {
    Activity,
    ChartNoAxesCombined,
    Clock,
    Database,
} from "lucide-react";

import { useAppSelector } from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../../utils/aivenFormat.utils";

import type {
    PostgresMetricSeries,
} from "../postgresMetrics.utils";

interface Props {
    series: readonly PostgresMetricSeries[];
    fetchedAt: string | null;
    serviceName: string;
}

export function PostgresMetricsSummary({
    series,
    fetchedAt,
    serviceName,
}: Props) {

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );

    const totalPoints = series.reduce(
        (total, metric) =>
            total + metric.points.length,
        0,
    );

    return (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

            <SummaryCard
                label="PostgreSQL Service"
                value={serviceName}
                icon={<Database className="size-5" />}
            />

            <SummaryCard
                label="Metric Series"
                value={series.length}
                icon={<Activity className="size-5" />}
            />

            <SummaryCard
                label="Data Points"
                value={totalPoints.toLocaleString("en-IN")}
                icon={<ChartNoAxesCombined className="size-5" />}
            />

            <SummaryCard
                label="Last Fetched"
                value={formatAivenDateTime(
                    fetchedAt,
                    timeZone,
                )}
                icon={<Clock className="size-5" />}
            />

        </div>
    );
}

function SummaryCard({
    label,
    value,
    icon,
}: {
    label: string;
    value: string | number;
    icon: ReactNode;
}) {

    return (
        <div className="flex min-w-0 items-center justify-between gap-3 rounded-lg border bg-card p-4">

            <div className="min-w-0 space-y-1">

                <p className="text-xs text-muted-foreground">
                    {label}
                </p>

                <p
                    className="truncate text-lg font-semibold tabular-nums"
                    title={String(value)}
                >
                    {value}
                </p>

            </div>

            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
                {icon}
            </div>

        </div>
    );
}