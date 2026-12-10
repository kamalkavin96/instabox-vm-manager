import {
    RefreshCw,
    Activity,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    POSTGRES_METRICS_PERIODS,
    isValidPostgresMetricsPeriod,
} from "../../utils/aivenPostgres.utils";

import type {
    AivenPostgresMetricsPeriod,
} from "../../types/aivenPostgres.types";

interface Props {
    period: AivenPostgresMetricsPeriod;
    pollingInterval: number;
    isFetching: boolean;
    disabled?: boolean;
    onPeriodChange: (
        period: AivenPostgresMetricsPeriod,
    ) => void;
    onPollingChange: (interval: number) => void;
    onRefresh: () => void;
}

const PERIOD_LABELS: Record<
    AivenPostgresMetricsPeriod,
    string
> = {
    hour: "Last Hour",
    day: "Last Day",
    week: "Last Week",
    month: "Last Month",
    year: "Last Year",
};

const POLLING_OPTIONS = [
    { value: 0, label: "Disabled" },
    { value: 30000, label: "30 Seconds" },
    { value: 60000, label: "1 Minute" },
    { value: 300000, label: "5 Minutes" },
];

export function PostgresMetricsToolbar({
    period,
    pollingInterval,
    isFetching,
    disabled = false,
    onPeriodChange,
    onPollingChange,
    onRefresh,
}: Props) {

    return (
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border bg-card p-4">

            <div className="flex items-center gap-3">

                <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
                    <Activity className="size-5 text-primary" />
                </div>

                <div>
                    <h3 className="text-sm font-semibold">
                        PostgreSQL Metrics
                    </h3>

                    <p className="text-xs text-muted-foreground">
                        Historical service performance
                    </p>
                </div>

            </div>

            <div className="flex flex-wrap items-end gap-3">

                <div className="space-y-1.5">

                    <Label>Time Range</Label>

                    <Select
                        value={period}
                        disabled={disabled}
                        onValueChange={(value) => {

                            if (isValidPostgresMetricsPeriod(value)) {

                                onPeriodChange(
                                    value as AivenPostgresMetricsPeriod,
                                );
                            }
                        }}
                    >
                        <SelectTrigger className="w-36">
                            <SelectValue />
                        </SelectTrigger>

                        <SelectContent>

                            {POSTGRES_METRICS_PERIODS.map((item) => (
                                <SelectItem key={item} value={item}>
                                    {PERIOD_LABELS[item]}
                                </SelectItem>
                            ))}

                        </SelectContent>
                    </Select>

                </div>

                <div className="space-y-1.5">

                    <Label>Auto Refresh</Label>

                    <Select
                        value={String(pollingInterval)}
                        disabled={disabled}
                        onValueChange={(value) => {

                            const interval = Number(value);

                            if (POLLING_OPTIONS.some(
                                (item) => item.value === interval,
                            )) {
                                onPollingChange(interval);
                            }
                        }}
                    >
                        <SelectTrigger className="w-36">
                            <SelectValue />
                        </SelectTrigger>

                        <SelectContent>

                            {POLLING_OPTIONS.map((item) => (
                                <SelectItem
                                    key={item.value}
                                    value={String(item.value)}
                                >
                                    {item.label}
                                </SelectItem>
                            ))}

                        </SelectContent>
                    </Select>

                </div>

                <Button
                    variant="outline"
                    disabled={disabled || isFetching}
                    onClick={onRefresh}
                >
                    <RefreshCw
                        className={
                            isFetching
                                ? "size-4 animate-spin"
                                : "size-4"
                        }
                    />

                    Refresh
                </Button>

            </div>

        </div>
    );
}