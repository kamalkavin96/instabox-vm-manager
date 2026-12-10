import type { ReactNode } from "react";

import {
    Eye,
    MoreHorizontal,
} from "lucide-react";

import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

import {
    AppTableToolbar,
} from "@/components/common/AppTableToolbar";

import {
    AppTablePagination,
} from "@/components/common/AppTablePagination";

import {
    useAppSelector,
} from "@/store/hooks";

import {
    selectAivenServiceDisplayMode,
} from "../../store/aiven.selectors";

import {
    useServiceFilters,
} from "../hooks/useServiceFilters";

import {
    getServiceDetailsPath,
} from "../utils/aivenService.utils";

import { ServiceFilters } from "./ServiceFilters";
import { ServiceViewToggle } from "./ServiceViewToggle";
import { ServiceTable } from "./ServiceTable";
import { ServiceGrid } from "./ServiceGrid";

import type {
    AivenService,
} from "../types/aivenService.types";

import type {
    AivenNormalizedError,
} from "../../types/aiven.error.types";


interface ServiceListProps {

    services: readonly AivenService[];

    fixedServiceType?: string;

    isLoading?: boolean;

    isFetching?: boolean;

    error?: AivenNormalizedError | null;

    onRefresh: () => void;

    toolbarActions?: ReactNode;

    renderActions?: (
        service: AivenService,
    ) => ReactNode;
}


function DefaultServiceActions({
    service,
}: {
    service: AivenService;
}) {

    return (
        <DropdownMenu>

            <DropdownMenuTrigger asChild>

                <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Actions for ${service.serviceName}`}
                >
                    <MoreHorizontal className="size-4" />
                </Button>

            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">

                <DropdownMenuItem asChild>

                    <Link
                        to={getServiceDetailsPath(service.id)}
                    >
                        <Eye className="size-4" />

                        View Details
                    </Link>

                </DropdownMenuItem>

            </DropdownMenuContent>

        </DropdownMenu>
    );
}


export function ServiceList({
    services,
    fixedServiceType,
    isLoading,
    isFetching,
    error,
    onRefresh,
    toolbarActions,
    renderActions,
}: ServiceListProps) {

    const displayMode = useAppSelector(
        selectAivenServiceDisplayMode,
    );


    const {

        filters,

        options,

        visibleServices,

        totalItems,

        page,

        pageSize,

        hasActiveFilters,

        updateFilter,

        resetFilters,

        setPage,

        setPageSize,

    } = useServiceFilters(
        services,
        fixedServiceType,
    );


    const actions = renderActions ??
        ((service: AivenService) => (

            <DefaultServiceActions
                service={service}
            />

        ));


    return (
        <div className="space-y-4">

            <AppTableToolbar
                search={filters.search}
                onSearchChange={(value) =>
                    updateFilter("search", value)
                }
                searchPlaceholder="Search services..."
                onRefresh={onRefresh}
                isRefreshing={isFetching}
                actions={

                    <div className="flex items-center gap-2">

                        {toolbarActions}

                        <ServiceViewToggle />

                    </div>

                }
            />


            <ServiceFilters
                filters={filters}
                options={options}
                fixedServiceType={fixedServiceType}
                hasActiveFilters={hasActiveFilters}
                onChange={updateFilter}
                onReset={resetFilters}
            />


            <div className="flex items-center justify-between text-xs text-muted-foreground">

                <span>
                    {totalItems} matching services
                </span>

                <span>
                    {displayMode === "grid"
                        ? "Grid view"
                        : "Table view"}
                </span>

            </div>


            {displayMode === "grid"

                ? (

                    <ServiceGrid
                        services={visibleServices}
                        isLoading={isLoading}
                        isFetching={isFetching}
                        error={error}
                        onRetry={onRefresh}
                        renderActions={actions}
                    />

                )

                : (

                    <ServiceTable
                        services={visibleServices}
                        isLoading={isLoading}
                        isFetching={isFetching}
                        error={error}
                        onRetry={onRefresh}
                        renderActions={actions}
                    />

                )

            }


            {totalItems > 0 && (

                <AppTablePagination
                    page={page}
                    pageSize={pageSize}
                    totalItems={totalItems}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                    pageSizeOptions={[12, 24, 48, 96]}
                />

            )}

        </div>
    );
}