import {
    useMemo,
    useState,
} from "react";

import { Activity } from "lucide-react";

import {
    AppTableToolbar,
} from "@/components/common/AppTableToolbar";

import {
    AppTablePagination,
} from "@/components/common/AppTablePagination";

import {
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import {
    PostgresMetricChart,
} from "./PostgresMetricChart";

import type {
    PostgresMetricSeries,
} from "../postgresMetrics.utils";

interface Props {
    series: readonly PostgresMetricSeries[];
}

export function PostgresMetricsGrid({
    series,
}: Props) {

    const [search, setSearch] =
        useState("");

    const [page, setPage] =
        useState(1);

    const [pageSize, setPageSize] =
        useState(6);

    const filteredSeries = useMemo(() => {

        const query = search.trim().toLowerCase();

        if (!query) return series;

        return series.filter((metric) =>

            metric.name.toLowerCase().includes(query) ||

            (metric.unit ?? "")
                .toLowerCase()
                .includes(query),
        );

    }, [series, search]);

    const currentPage = Math.min(
        page,
        Math.max(
            1,
            Math.ceil(filteredSeries.length / pageSize),
        ),
    );

    const visibleSeries = filteredSeries.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
    );

    return (
        <div className="space-y-4">

            <AppTableToolbar
                search={search}
                searchPlaceholder="Search metrics..."
                onSearchChange={(value) => {
                    setSearch(value);
                    setPage(1);
                }}
            />

            {visibleSeries.length === 0 ? (

                <AppEmptyState
                    icon={Activity}
                    title="No matching metrics"
                    description="Try searching for another metric."
                    bordered
                />

            ) : (

                <div className="grid min-w-0 grid-cols-1 gap-4 2xl:grid-cols-2">

                    {visibleSeries.map((metric) => (

                        <PostgresMetricChart
                            key={metric.id}
                            series={metric}
                        />

                    ))}

                </div>

            )}

            <AppTablePagination
                page={currentPage}
                pageSize={pageSize}
                totalItems={filteredSeries.length}
                pageSizeOptions={[6, 12, 24]}
                onPageChange={setPage}
                onPageSizeChange={(value) => {
                    setPageSize(value);
                    setPage(1);
                }}
            />

        </div>
    );
}