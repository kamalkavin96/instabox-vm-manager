import {
    useId,
    useMemo,
    useState,
} from "react";

import { Activity } from "lucide-react";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import { useAppSelector } from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../../utils/aivenFormat.utils";

import {
    formatMetricValue,
    getMetricStatistics,
    sampleMetricPoints,
    type PostgresMetricSeries,
} from "../postgresMetrics.utils";

interface Props {
    series: PostgresMetricSeries;
}

const WIDTH = 600;
const HEIGHT = 220;

const PADDING = {
    top: 16,
    right: 20,
    bottom: 28,
    left: 65,
};

const CHART_WIDTH =
    WIDTH - PADDING.left - PADDING.right;

const CHART_HEIGHT =
    HEIGHT - PADDING.top - PADDING.bottom;

export function PostgresMetricChart({
    series,
}: Props) {

    const gradientId = useId();

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );

    const [hoveredIndex, setHoveredIndex] =
        useState<number | null>(null);

    const statistics = useMemo(
        () => getMetricStatistics(series.points),
        [series.points],
    );

    const points = useMemo(
        () => sampleMetricPoints(series.points, 500),
        [series.points],
    );

    if (!statistics || points.length === 0) {
        return null;
    }

    const start = points[0].timestamp;

    const end =
        points[points.length - 1].timestamp;

    const timeRange = Math.max(end - start, 1);

    const rawRange =
        statistics.maximum - statistics.minimum;

    const padding = rawRange === 0
        ? Math.max(Math.abs(statistics.maximum) * 0.05, 1)
        : rawRange * 0.05;

    const minimum = statistics.minimum - padding;
    const maximum = statistics.maximum + padding;

    const valueRange = maximum - minimum;

    function getX(timestamp: number) {

        if (start === end) {
            return PADDING.left + CHART_WIDTH / 2;
        }

        return PADDING.left +
            ((timestamp - start) / timeRange) *
            CHART_WIDTH;
    }

    function getY(value: number) {

        return PADDING.top +
            (1 - (value - minimum) / valueRange) *
            CHART_HEIGHT;
    }

    const coordinates = points.map((point) => ({
        x: getX(point.timestamp),
        y: getY(point.value),
    }));

    const linePath = coordinates
        .map((point, index) =>
            `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`,
        )
        .join(" ");

    const first = coordinates[0];

    const last =
        coordinates[coordinates.length - 1];

    const baseline = HEIGHT - PADDING.bottom;

    const areaPath = [
        linePath,
        `L ${last.x} ${baseline}`,
        `L ${first.x} ${baseline}`,
        "Z",
    ].join(" ");

    const hoveredPoint =
        hoveredIndex === null
            ? null
            : points[hoveredIndex] ?? null;

    const gridLines = Array.from(
        { length: 5 },
        (_, index) => {

            const value =
                maximum - (valueRange * index / 4);

            return {
                value,
                y: getY(value),
            };
        },
    );

    const timeLabels = start === end
        ? [start]
        : [start, start + timeRange / 2, end];

    const formatTime = (timestamp: number) =>
        new Intl.DateTimeFormat("en-IN", {
            timeZone,
            ...(timeRange >= 86400000
                ? {
                    day: "2-digit",
                    month: "short",
                }
                : {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                }),
        }).format(timestamp);

    return (
        <AppSectionCard
            title={series.name}
            description={
                `${series.points.length} data points` +
                (series.unit ? ` · ${series.unit}` : "")
            }
            icon={Activity}
        >

            <div className="space-y-4">

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                    <Statistic
                        label="Latest"
                        value={formatMetricValue(
                            statistics.latest,
                            series.unit,
                        )}
                    />

                    <Statistic
                        label="Minimum"
                        value={formatMetricValue(
                            statistics.minimum,
                            series.unit,
                        )}
                    />

                    <Statistic
                        label="Maximum"
                        value={formatMetricValue(
                            statistics.maximum,
                            series.unit,
                        )}
                    />

                    <Statistic
                        label="Average"
                        value={formatMetricValue(
                            statistics.average,
                            series.unit,
                        )}
                    />

                </div>

                <div className="relative rounded-md border bg-background p-2">

                    <svg
                        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                        className="h-auto w-full text-primary"
                        role="img"
                        aria-label={`${series.name} time-series chart`}
                        onMouseLeave={() =>
                            setHoveredIndex(null)
                        }
                        onMouseMove={(event) => {

                            const bounds =
                                event.currentTarget.getBoundingClientRect();

                            const x =
                                ((event.clientX - bounds.left) /
                                    bounds.width) * WIDTH;

                            let nearest = 0;
                            let distance = Infinity;

                            coordinates.forEach((point, index) => {

                                const currentDistance =
                                    Math.abs(point.x - x);

                                if (currentDistance < distance) {
                                    nearest = index;
                                    distance = currentDistance;
                                }
                            });

                            setHoveredIndex(nearest);
                        }}
                    >

                        <defs>

                            <linearGradient
                                id={gradientId}
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                            >
                                <stop
                                    offset="0%"
                                    stopColor="currentColor"
                                    stopOpacity={0.18}
                                />

                                <stop
                                    offset="100%"
                                    stopColor="currentColor"
                                    stopOpacity={0.01}
                                />
                            </linearGradient>

                        </defs>

                        {gridLines.map((line, index) => (

                            <g key={index}>

                                <line
                                    x1={PADDING.left}
                                    x2={WIDTH - PADDING.right}
                                    y1={line.y}
                                    y2={line.y}
                                    className="stroke-border"
                                    strokeDasharray="4 4"
                                />

                                <text
                                    x={PADDING.left - 8}
                                    y={line.y + 4}
                                    textAnchor="end"
                                    className="fill-muted-foreground"
                                    fontSize={10}
                                >
                                    {formatMetricValue(line.value)}
                                </text>

                            </g>

                        ))}

                        <path
                            d={areaPath}
                            fill={`url(#${gradientId})`}
                        />

                        <path
                            d={linePath}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                        />

                        {points.length === 1 && (
                            <circle
                                cx={first.x}
                                cy={first.y}
                                r={4}
                                fill="currentColor"
                            />
                        )}

                        {timeLabels.map((timestamp, index) => (

                            <text
                                key={timestamp}
                                x={getX(timestamp)}
                                y={HEIGHT - 8}
                                textAnchor={
                                    timeLabels.length === 1
                                        ? "middle"
                                        : index === 0
                                            ? "start"
                                            : index === timeLabels.length - 1
                                                ? "end"
                                                : "middle"
                                }
                                className="fill-muted-foreground"
                                fontSize={10}
                            >
                                {formatTime(timestamp)}
                            </text>

                        ))}

                        {hoveredPoint && (

                            <g>

                                <line
                                    x1={getX(hoveredPoint.timestamp)}
                                    x2={getX(hoveredPoint.timestamp)}
                                    y1={PADDING.top}
                                    y2={baseline}
                                    className="stroke-muted-foreground"
                                    strokeDasharray="4 4"
                                />

                                <circle
                                    cx={getX(hoveredPoint.timestamp)}
                                    cy={getY(hoveredPoint.value)}
                                    r={4}
                                    fill="currentColor"
                                    className="stroke-background"
                                    strokeWidth={2}
                                />

                            </g>

                        )}

                    </svg>

                    {hoveredPoint && (

                        <div className="pointer-events-none absolute right-3 top-3 space-y-1 rounded-md border bg-popover p-3 shadow-md">

                            <p className="text-xs text-muted-foreground">
                                {formatAivenDateTime(
                                    new Date(
                                        hoveredPoint.timestamp,
                                    ).toISOString(),
                                    timeZone,
                                )}
                            </p>

                            <p className="text-sm font-semibold">
                                {formatMetricValue(
                                    hoveredPoint.value,
                                    series.unit,
                                )}
                            </p>

                        </div>

                    )}

                </div>

            </div>

        </AppSectionCard>
    );
}

function Statistic({
    label,
    value,
}: {
    label: string;
    value: string;
}) {

    return (
        <div className="min-w-0 rounded-md border bg-muted/20 p-3">

            <p className="text-xs text-muted-foreground">
                {label}
            </p>

            <p
                className="truncate text-sm font-semibold tabular-nums"
                title={value}
            >
                {value}
            </p>

        </div>
    );
}