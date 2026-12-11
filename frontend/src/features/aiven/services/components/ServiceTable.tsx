import { useMemo, useState } from "react";

import {
    MoreHorizontal,
    ExternalLink,
    Copy,
    Trash2,
} from "lucide-react";

import { Link } from "react-router-dom";
import { toast } from "sonner";

import {
    AppDataTable,
    type AppTableColumn,
} from "@/components/common/AppDataTable";

import {
    AppTableToolbar,
} from "@/components/common/AppTableToolbar";

import {
    AppTablePagination,
} from "@/components/common/AppTablePagination";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import { aivenPaths } from "../../constants/aiven.paths";

import {
    ServiceTypeBadge,
    ServiceTypeIcon,
    getServiceTypeConfig,
} from "./ServiceTypeBadge";

import { ServiceStatusBadge } from "./ServiceStatusBadge";

import {
    DeleteServiceDialog,
} from "./DeleteServiceDialog";

import {
    formatServiceDate,
    getServiceErrorMessage,
} from "../utils/service.utils";

import type {
    AivenService,
} from "../types/aivenService.types";


interface ServiceTableProps {

    services: AivenService[];

    isLoading?: boolean;
    isFetching?: boolean;
    isError?: boolean;
    error?: unknown;

    onRefresh: () => void;

    showProject?: boolean;
    showOrganization?: boolean;
    allowDelete?: boolean;
}


export function ServiceTable({

    services,

    isLoading = false,
    isFetching = false,
    isError = false,
    error,

    onRefresh,

    showProject = true,
    showOrganization = false,
    allowDelete = true,

}: ServiceTableProps) {

    const [search, setSearch] = useState("");

    const [typeFilter, setTypeFilter] = useState("");

    const [stateFilter, setStateFilter] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);

    const [deletingService, setDeletingService] =
        useState<AivenService | null>(null);


    // FILTER OPTIONS

    const serviceTypes = useMemo(() =>

        [...new Set(
            services.map((service) => service.serviceType)
        )].filter(Boolean).sort(),

        [services],
    );


    const serviceStates = useMemo(() =>

        [...new Set(
            services.map(
                (service) => service.state || "UNKNOWN"
            )
        )].sort(),

        [services],
    );


    // SEARCH AND FILTER

    const filteredServices = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        return services.filter((service) => {

            const matchesType =
                !typeFilter
                || service.serviceType === typeFilter;

            const matchesState =
                !stateFilter
                || (service.state || "UNKNOWN") === stateFilter;

            const matchesSearch =
                !keyword
                || [
                    service.serviceName,
                    service.serviceType,
                    getServiceTypeConfig(service.serviceType).label,
                    service.projectId,
                    service.organizationId,
                    service.plan,
                    service.cloudName,
                    service.host,
                ].some((value) =>
                    value?.toLowerCase().includes(keyword),
                );

            return matchesType
                && matchesState
                && matchesSearch;
        });

    }, [services, search, typeFilter, stateFilter]);


    // PAGINATION

    const pageCount = Math.max(
        1,
        Math.ceil(filteredServices.length / pageSize),
    );

    const currentPage = Math.min(page, pageCount);

    const visibleServices = filteredServices.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
    );


    function clearFilters() {

        setSearch("");
        setTypeFilter("");
        setStateFilter("");
        setPage(1);
    }


    async function handleCopy(value: string) {

        try {

            await navigator.clipboard.writeText(value);

            toast.success("Copied to clipboard");

        } catch {

            toast.error("Unable to copy value");
        }
    }


    // TABLE COLUMNS

    const columns: AppTableColumn<AivenService>[] = [

        {
            id: "serviceName",
            header: "Service Name",

            cell: (service) => (

                <div className="flex items-center gap-2.5">

                    <ServiceTypeIcon
                        serviceType={service.serviceType}
                    />

                    <div className="min-w-0">

                        <Link
                            to={aivenPaths.serviceDetails(
                                service.projectId,
                                service.serviceName,
                            )}
                            className="
                                text-sm font-medium
                                text-primary hover:underline
                            "
                        >
                            {service.serviceName}
                        </Link>

                        <p className="text-xs text-muted-foreground">
                            {service.serviceVersion
                                ? `Version ${service.serviceVersion}`
                                : getServiceTypeConfig(
                                    service.serviceType
                                ).label}
                        </p>

                    </div>

                </div>
            ),
        },

        {
            id: "serviceType",
            header: "Type",

            cell: (service) => (
                <ServiceTypeBadge
                    serviceType={service.serviceType}
                />
            ),
        },
    ];


    if (showProject) {

        columns.push({

            id: "projectId",
            header: "Project",

            cell: (service) => (

                <Link
                    to={aivenPaths.projectDetails(service.projectId)}
                    className="text-sm text-primary hover:underline"
                >
                    {service.projectId}
                </Link>

            ),
        });
    }


    if (showOrganization) {

        columns.push({

            id: "organizationId",
            header: "Organization",

            cell: (service) => (

                <Link
                    to={aivenPaths.organizationDetails(
                        service.organizationId,
                    )}
                    className="text-xs text-primary hover:underline"
                >
                    {service.organizationId}
                </Link>

            ),
        });
    }


    columns.push(

        {
            id: "plan",
            header: "Plan",

            cell: (service) => (
                <span className="rounded bg-muted px-2 py-1 text-xs">
                    {service.plan || "—"}
                </span>
            ),
        },

        {
            id: "state",
            header: "State",

            cell: (service) => (
                <ServiceStatusBadge state={service.state} />
            ),
        },

        {
            id: "cloudName",
            header: "Cloud",

            cell: (service) => (
                <span className="text-xs">
                    {service.cloudName || "—"}
                </span>
            ),
        },

        {
            id: "syncedAt",
            header: "Last Synced",

            cell: (service) => (
                <span className="whitespace-nowrap text-xs">
                    {formatServiceDate(service.syncedAt)}
                </span>
            ),
        },

        {
            id: "actions",
            header: "Actions",

            cell: (service) => (

                <DropdownMenu>

                    <DropdownMenuTrigger asChild>

                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label="Service actions"
                        >
                            <MoreHorizontal className="size-4" />
                        </Button>

                    </DropdownMenuTrigger>

                    <DropdownMenuContent
                        align="end"
                        className="w-48"
                    >

                        <DropdownMenuItem asChild>

                            <Link to={aivenPaths.serviceDetails(
                                service.projectId,
                                service.serviceName,
                            )}>
                                <ExternalLink className="size-4" />
                                View Details
                            </Link>

                        </DropdownMenuItem>

                        <DropdownMenuItem
                            onClick={() =>
                                handleCopy(service.serviceName)
                            }
                        >
                            <Copy className="size-4" />
                            Copy Service Name
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            disabled={!service.host}
                            onClick={() => {
                                if (service.host) {
                                    handleCopy(service.host);
                                }
                            }}
                        >
                            <Copy className="size-4" />
                            Copy Host
                        </DropdownMenuItem>

                        {allowDelete && (

                            <>

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                    disabled={isError || !!deletingService}
                                    className="
                                        text-destructive
                                        focus:bg-destructive/10
                                        focus:text-destructive
                                    "
                                    onClick={() =>
                                        setDeletingService(service)
                                    }
                                >
                                    <Trash2 className="size-4" />
                                    Delete Service
                                </DropdownMenuItem>

                            </>

                        )}

                    </DropdownMenuContent>

                </DropdownMenu>
            ),
        },
    );


    const hasFilters =
        Boolean(search.trim() || typeFilter || stateFilter);


    return (
        <div className="space-y-3">

            <AppTableToolbar
                search={search}
                onSearchChange={(value) => {
                    setSearch(value);
                    setPage(1);
                }}
                searchPlaceholder="Search services..."
                onRefresh={onRefresh}
                isRefreshing={isFetching}
            />


            {/* FILTERS */}

            <div className="flex flex-wrap items-center gap-2">

                <select
                    aria-label="Filter service type"
                    value={typeFilter}
                    className="
                        h-8 rounded-md border bg-background
                        px-3 text-xs
                    "
                    onChange={(event) => {
                        setTypeFilter(event.target.value);
                        setPage(1);
                    }}
                >

                    <option value="">All Service Types</option>

                    {serviceTypes.map((type) => (

                        <option key={type} value={type}>
                            {getServiceTypeConfig(type).label}
                        </option>

                    ))}

                </select>


                <select
                    aria-label="Filter service state"
                    value={stateFilter}
                    className="
                        h-8 rounded-md border bg-background
                        px-3 text-xs
                    "
                    onChange={(event) => {
                        setStateFilter(event.target.value);
                        setPage(1);
                    }}
                >

                    <option value="">All States</option>

                    {serviceStates.map((state) => (

                        <option key={state} value={state}>
                            {state}
                        </option>

                    ))}

                </select>


                {hasFilters && (

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearFilters}
                    >
                        Clear Filters
                    </Button>

                )}

                <span className="ml-auto text-xs text-muted-foreground">
                    {isLoading
                        ? "Loading..."
                        : isError
                            ? "Unable to load latest results"
                            : `${filteredServices.length} services`}
                </span>

            </div>


            {/* DATA TABLE */}

            <AppDataTable
                data={visibleServices}
                columns={columns}
                getRowId={(service) => service.id}
                isLoading={isLoading}
                isFetching={isFetching}
                error={
                    isError
                        ? {
                            title: "Unable to load services",
                            message: getServiceErrorMessage(error),
                            retryable: true,
                        }
                        : null
                }
                onRetry={onRefresh}
                emptyTitle={
                    hasFilters
                        ? "No matching services"
                        : "No services found"
                }
                emptyDescription={
                    hasFilters
                        ? "Try changing your filters."
                        : "Synchronize resources to import services."
                }
                emptyActions={
                    hasFilters ? (

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={clearFilters}
                        >
                            Clear Filters
                        </Button>

                    ) : undefined
                }
            />


            {/* PAGINATION */}

            {filteredServices.length > 0 && (

                <AppTablePagination
                    page={currentPage}
                    pageSize={pageSize}
                    totalItems={filteredServices.length}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                />

            )}


            {/* DELETE DIALOG */}

            {deletingService && (

                <DeleteServiceDialog
                    key={deletingService.id}
                    open={true}
                    service={deletingService}
                    onClose={() => setDeletingService(null)}
                />

            )}

        </div>
    );
}