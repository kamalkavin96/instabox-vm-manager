import { Activity, Layers3, Server, Circle } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface MetricBadgeProps {
    label: string;
    value: number;
    icon: LucideIcon;
    loading?: boolean;
    active?: boolean;
}

function MetricBadge({
    label,
    value,
    icon: Icon,
    loading,
    active,
}: MetricBadgeProps) {
    return (
        <div className="
            inline-flex h-6 items-center gap-1.5
            rounded-md border bg-background
            px-2 text-xs
        ">
            <Icon className={`size-3 ${
                active
                    ? "text-green-600 dark:text-green-400"
                    : "text-muted-foreground"
            }`} />

            <span className="text-muted-foreground">
                {label}
            </span>

            {loading ? (
                <span className="h-3 w-5 animate-pulse rounded bg-muted" />
            ) : (
                <span className="font-semibold tabular-nums text-foreground">
                    {value}
                </span>
            )}
        </div>
    );
}

interface ServiceHeaderMetricsProps {
    total: number;
    running: number;
    otherStates: number;
    types: number;
    loading?: boolean;
}

export function ServiceHeaderMetrics({
    total,
    running,
    otherStates,
    types,
    loading,
}: ServiceHeaderMetricsProps) {
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            <MetricBadge
                label="Total"
                value={total}
                icon={Server}
                loading={loading}
            />

            <MetricBadge
                label="Running"
                value={running}
                icon={Activity}
                loading={loading}
                active
            />

            <MetricBadge
                label="Other"
                value={otherStates}
                icon={Circle}
                loading={loading}
            />

            <MetricBadge
                label="Types"
                value={types}
                icon={Layers3}
                loading={loading}
            />
        </div>
    );
}