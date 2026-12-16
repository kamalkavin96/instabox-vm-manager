import { useMemo, useState } from "react";

import {
    MoreHorizontal,
    ExternalLink,
    Copy,
    Trash2,
    Database,
    Activity,
    ChevronDown,
    type LucideIcon,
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
    getServiceTypeConfig,
} from "./ServiceTypeBadge";

import { ServiceStatusBadge } from "./ServiceStatusBadge";

import { DeleteServiceDialog } from "./DeleteServiceDialog";

import {
    formatServiceDate,
    getServiceErrorMessage,
} from "../utils/service.utils";

import type {
    AivenService,
} from "../types/aivenService.types";


// ============================================================
// TYPES
// ============================================================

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

    showToolbar?: boolean;

    externalFiltersActive?: boolean;
    onClearExternalFilters?: () => void;
}


// ============================================================
// SERVICE TYPE ICON COLORS
// ============================================================

const SERVICE_ICON_COLORS: Record<string, string> = {

    pg: "text-blue-600 dark:text-blue-400",

    postgresql: "text-blue-600 dark:text-blue-400",

    mysql: "text-orange-600 dark:text-orange-400",

    kafka: "text-violet-600 dark:text-violet-400",

    opensearch: "text-cyan-600 dark:text-cyan-400",

    valkey: "text-red-600 dark:text-red-400",

    redis: "text-red-600 dark:text-red-400",

};


// ============================================================
// UTILITIES
// ============================================================

async function copyToClipboard(
    value: string,
    label: string,
) {

    try {

        await navigator.clipboard.writeText(value);

        toast.success(`${label} copied`);

    } catch {

        toast.error(`Unable to copy ${label.toLowerCase()}`);

    }
}


function uniqueValues(values: string[]): string[] {

    return [...new Set(values)]
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));
}


// ============================================================
// SERVICE NAME CELL
// ============================================================

function ServiceNameCell({
    service,
}: {
    service: AivenService;
}) {

    const config = getServiceTypeConfig(service.serviceType);

    const Icon = config.icon;

    return (
        <div className="flex min-w-0 items-center gap-2.5">

            {/* BLUE SERVICE ICON */}

            <div
                className="
                    flex size-8 shrink-0 items-center
                    justify-center rounded-md
                    border border-blue-500/15
                    bg-blue-500/10
                "
            >
                <Icon
                    className="
                        size-4
                        text-blue-600 dark:text-blue-400
                    "
                />
            </div>


            {/* SERVICE NAME AND VERSION */}

            <div className="min-w-0 space-y-0.5">

                <Link
                    to={aivenPaths.serviceDetails(
                        service.projectId,
                        service.serviceName,
                    )}
                    title={service.serviceName}
                    className="
                        block max-w-64 truncate
                        text-sm font-medium
                        text-primary hover:underline
                    "
                >
                    {service.serviceName}
                </Link>

                <p className="text-[11px] text-muted-foreground">

                    {config.label}

                    {service.serviceVersion && (
                        <>
                            {" · "}
                            v{service.serviceVersion}
                        </>
                    )}

                </p>

            </div>

        </div>
    );
}


// ============================================================
// SERVICE TYPE CELL
// ============================================================

function ServiceTypeCell({
    serviceType,
}: {
    serviceType: string;
}) {

    const config = getServiceTypeConfig(serviceType);

    const Icon = config.icon;

    const normalizedType =
        serviceType?.trim().toLowerCase() || "";

    const iconColor =
        SERVICE_ICON_COLORS[normalizedType]
        || "text-muted-foreground";

    return (
        <span
            className="
                inline-flex h-6 items-center gap-1.5
                whitespace-nowrap rounded-md
                border border-border
                bg-muted/40 px-2
                text-[11px] font-medium
                text-foreground
            "
        >

            {/* SERVICE-SPECIFIC COLORED ICON */}

            <Icon
                className={`
                    size-3.5 shrink-0
                    ${iconColor}
                `}
            />

            {/* NEUTRAL BADGE TEXT */}

            {config.label}

        </span>
    );
}


// ============================================================
// SERVICE ROW ACTIONS
// ============================================================

function ServiceRowActions({
    service,
    allowDelete,
    disabled,
    onDelete,
}: {
    service: AivenService;
    allowDelete: boolean;
    disabled: boolean;
    onDelete: (service: AivenService) => void;
}) {

    const endpoint =
        service.host && service.port != null
            ? `${service.host}:${service.port}`
            : null;

    return (
        <DropdownMenu>

            <DropdownMenuTrigger asChild>

                <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    aria-label={`Actions for ${service.serviceName}`}
                >
                    <MoreHorizontal className="size-4" />
                </Button>

            </DropdownMenuTrigger>


            <DropdownMenuContent
                align="end"
                className="w-52"
            >

                {/* VIEW SERVICE */}

                <DropdownMenuItem asChild>

                    <Link
                        to={aivenPaths.serviceDetails(
                            service.projectId,
                            service.serviceName,
                        )}
                    >
                        <ExternalLink className="size-4" />

                        View Details
                    </Link>

                </DropdownMenuItem>


                {/* VIEW PROJECT */}

                <DropdownMenuItem asChild>

                    <Link
                        to={aivenPaths.projectDetails(
                            service.projectId,
                        )}
                    >
                        <ExternalLink className="size-4" />

                        View Project
                    </Link>

                </DropdownMenuItem>


                <DropdownMenuSeparator />


                {/* COPY SERVICE NAME */}

                <DropdownMenuItem
                    onClick={() => {
                        void copyToClipboard(
                            service.serviceName,
                            "Service name",
                        );
                    }}
                >
                    <Copy className="size-4" />

                    Copy Service Name
                </DropdownMenuItem>


                {/* COPY PROJECT ID */}

                <DropdownMenuItem
                    onClick={() => {
                        void copyToClipboard(
                            service.projectId,
                            "Project ID",
                        );
                    }}
                >
                    <Copy className="size-4" />

                    Copy Project ID
                </DropdownMenuItem>


                {/* COPY HOST */}

                <DropdownMenuItem
                    disabled={!service.host}
                    onClick={() => {

                        if (service.host) {

                            void copyToClipboard(
                                service.host,
                                "Host",
                            );

                        }

                    }}
                >
                    <Copy className="size-4" />

                    Copy Host
                </DropdownMenuItem>


                {/* COPY ENDPOINT */}

                <DropdownMenuItem
                    disabled={!endpoint}
                    onClick={() => {

                        if (endpoint) {

                            void copyToClipboard(
                                endpoint,
                                "Endpoint",
                            );

                        }

                    }}
                >
                    <Copy className="size-4" />

                    Copy Endpoint
                </DropdownMenuItem>


                {/* DELETE SERVICE */}

                {allowDelete && (
                    <>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem
                            disabled={disabled}
                            className="
                                text-destructive
                                focus:bg-destructive/10
                                focus:text-destructive
                            "
                            onClick={() => onDelete(service)}
                        >
                            <Trash2 className="size-4" />

                            Delete Service
                        </DropdownMenuItem>

                    </>
                )}

            </DropdownMenuContent>

        </DropdownMenu>
    );
}


// ============================================================
// INTERNAL FILTER SELECT
// ============================================================

function InternalFilterSelect({
    label,
    value,
    options,
    icon: Icon,
    onChange,
    getLabel,
}: {
    label: string;
    value: string;
    options: string[];
    icon: LucideIcon;
    onChange: (value: string) => void;
    getLabel?: (value: string) => string;
}) {

    const selectedOptionMissing =
        Boolean(value) && !options.includes(value);

    return (
        <div
            className={`
                relative flex min-w-36 items-center
                rounded-md border bg-background
                transition-colors
                ${value
                    ? "border-foreground/30 bg-muted/30"
                    : "hover:border-foreground/30"}
            `}
        >

            <Icon
                className="
                    pointer-events-none absolute left-2.5
                    size-3.5 text-muted-foreground
                "
            />

            <select
                aria-label={label}
                value={value}
                onChange={event =>
                    onChange(event.target.value)
                }
                className="
                    h-8 w-full appearance-none
                    rounded-md bg-transparent
                    pl-8 pr-7 text-xs
                    outline-none
                    focus-visible:ring-1
                    focus-visible:ring-ring
                "
            >

                <option value="">
                    {label}
                </option>

                {selectedOptionMissing && (
                    <option value={value}>
                        {getLabel ? getLabel(value) : value}
                    </option>
                )}

                {options.map(option => (
                    <option
                        key={option}
                        value={option}
                    >
                        {getLabel
                            ? getLabel(option)
                            : option}
                    </option>
                ))}

            </select>

            <ChevronDown
                className="
                    pointer-events-none absolute right-2
                    size-3.5 text-muted-foreground
                "
            />

        </div>
    );
}


// ============================================================
// MAIN SERVICE TABLE
// ============================================================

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

    showToolbar = true,

    externalFiltersActive = false,
    onClearExternalFilters,

}: ServiceTableProps) {


    // ========================================================
    // STATE
    // ========================================================

    const [search, setSearch] = useState("");

    const [typeFilter, setTypeFilter] = useState("");

    const [stateFilter, setStateFilter] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);

    const [deletingService, setDeletingService] =
        useState<AivenService | null>(null);


    // ========================================================
    // INTERNAL FILTER OPTIONS
    // ========================================================

    const serviceTypes = useMemo(() => {

        return uniqueValues(
            services.map(service => service.serviceType),
        );

    }, [services]);


    const serviceStates = useMemo(() => {

        return uniqueValues(
            services.map(
                service => service.state || "UNKNOWN",
            ),
        );

    }, [services]);


    // ========================================================
    // FILTERED SERVICES
    // ========================================================

    const filteredServices = useMemo(() => {

        // Parent page already controls filtering.

        if (!showToolbar) {
            return services;
        }

        const keyword = search.trim().toLowerCase();

        return services.filter(service => {

            const matchesType =
                !typeFilter ||
                service.serviceType === typeFilter;


            const matchesState =
                !stateFilter ||
                (service.state || "UNKNOWN") === stateFilter;


            const matchesSearch =
                !keyword ||
                [
                    service.serviceName,

                    service.serviceType,

                    getServiceTypeConfig(
                        service.serviceType,
                    ).label,

                    service.serviceVersion,

                    service.serviceTypeDescription,

                    service.projectId,

                    service.organizationId,

                    service.plan,

                    service.state,

                    service.cloudName,

                    service.cloudDescription,

                    service.host,

                    service.port?.toString(),

                ].some(value =>
                    value?.toLowerCase().includes(keyword),
                );


            return (
                matchesType &&
                matchesState &&
                matchesSearch
            );

        });

    }, [
        services,
        search,
        typeFilter,
        stateFilter,
        showToolbar,
    ]);


    // ========================================================
    // PAGINATION
    // ========================================================

    const pageCount = Math.max(
        1,
        Math.ceil(filteredServices.length / pageSize),
    );


    const currentPage = Math.min(page, pageCount);


    const visibleServices = useMemo(() => {

        const start = (currentPage - 1) * pageSize;

        return filteredServices.slice(
            start,
            start + pageSize,
        );

    }, [
        filteredServices,
        currentPage,
        pageSize,
    ]);


    // ========================================================
    // FILTER STATE
    // ========================================================

    const hasInternalFilters =
        showToolbar &&
        Boolean(
            search.trim() ||
            typeFilter ||
            stateFilter,
        );


    const hasFilters =
        externalFiltersActive || hasInternalFilters;


    function clearFilters() {

        setSearch("");

        setTypeFilter("");

        setStateFilter("");

        setPage(1);

        onClearExternalFilters?.();
    }


    // ========================================================
    // TABLE COLUMNS
    // ========================================================

    const columns: AppTableColumn<AivenService>[] = [

        // SERVICE NAME — BLUE ICON

        {
            id: "serviceName",

            header: "Service Name",

            cell: service => (
                <ServiceNameCell service={service} />
            ),
        },


        // SERVICE TYPE — COLORED ICON BADGE

        {
            id: "serviceType",

            header: "Type",

            cell: service => (
                <ServiceTypeCell
                    serviceType={service.serviceType}
                />
            ),
        },

    ];


    // PROJECT COLUMN

    if (showProject) {

        columns.push({

            id: "projectId",

            header: "Project",

            cell: service => (

                <Link
                    to={aivenPaths.projectDetails(
                        service.projectId,
                    )}
                    title={service.projectId}
                    className="
                        block max-w-44 truncate
                        text-xs font-medium
                        text-primary hover:underline
                    "
                >
                    {service.projectId}
                </Link>

            ),
        });

    }


    // ORGANIZATION COLUMN

    if (showOrganization) {

        columns.push({

            id: "organizationId",

            header: "Organization",

            cell: service => (

                <Link
                    to={aivenPaths.organizationDetails(
                        service.organizationId,
                    )}
                    title={service.organizationId}
                    className="
                        block max-w-44 truncate
                        text-xs font-medium
                        text-primary hover:underline
                    "
                >
                    {service.organizationId}
                </Link>

            ),
        });

    }


    columns.push(

        // PLAN

        {
            id: "plan",

            header: "Plan",

            cell: service => (

                <span
                    className="
                        inline-flex whitespace-nowrap
                        rounded border bg-muted/30
                        px-1.5 py-0.5 text-[11px]
                    "
                >
                    {service.plan || "—"}
                </span>

            ),
        },


        // STATE

        {
            id: "state",

            header: "State",

            cell: service => (

                <ServiceStatusBadge
                    state={service.state}
                />

            ),
        },


        // CLOUD

        {
            id: "cloudName",

            header: "Cloud",

            cell: service => (

                <span
                    title={service.cloudDescription || undefined}
                    className="
                        block max-w-36 truncate
                        text-xs text-muted-foreground
                    "
                >
                    {service.cloudName || "—"}
                </span>

            ),
        },


        // LAST SYNCHRONIZED

        {
            id: "syncedAt",

            header: "Last Synced",

            cell: service => (

                <span
                    className="
                        whitespace-nowrap text-xs
                        text-muted-foreground
                    "
                >
                    {formatServiceDate(service.syncedAt)}
                </span>

            ),
        },


        // ACTIONS

        {
            id: "actions",

            header: "Actions",

            cell: service => (

                <ServiceRowActions

                    service={service}

                    allowDelete={allowDelete}

                    disabled={
                        isError ||
                        isFetching ||
                        Boolean(deletingService)
                    }

                    onDelete={setDeletingService}

                />

            ),
        },

    );


    // ========================================================
    // RENDER
    // ========================================================

    return (
        <div className="space-y-2.5">

            {/* INTERNAL TOOLBAR */}

            {showToolbar && (
                <div className="space-y-2">

                    <AppTableToolbar

                        search={search}

                        onSearchChange={value => {

                            setSearch(value);

                            setPage(1);

                        }}

                        searchPlaceholder="Search services..."

                        onRefresh={onRefresh}

                        isRefreshing={isFetching}

                    />


                    {/* INTERNAL FILTER CONTROLS */}

                    <div className="flex flex-wrap items-center gap-2">

                        <InternalFilterSelect

                            label="All Service Types"

                            icon={Database}

                            value={typeFilter}

                            options={serviceTypes}

                            getLabel={value =>
                                getServiceTypeConfig(value).label
                            }

                            onChange={value => {

                                setTypeFilter(value);

                                setPage(1);

                            }}

                        />


                        <InternalFilterSelect

                            label="All States"

                            icon={Activity}

                            value={stateFilter}

                            options={serviceStates}

                            onChange={value => {

                                setStateFilter(value);

                                setPage(1);

                            }}

                        />


                        {hasInternalFilters && (

                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 text-xs"
                                onClick={clearFilters}
                            >
                                Clear Filters
                            </Button>

                        )}


                        <span
                            className="
                                ml-auto text-xs
                                text-muted-foreground
                            "
                        >

                            {isLoading
                                ? "Loading..."
                                : isError
                                    ? "Unable to load latest results"
                                    : `${filteredServices.length} of ${services.length} services`
                            }

                        </span>

                    </div>

                </div>
            )}


            {/* DATA TABLE */}

            <AppDataTable

                data={visibleServices}

                columns={columns}

                getRowId={service => service.id}

                isLoading={isLoading}

                isFetching={isFetching}

                error={
                    isError
                        ? {
                            title: "Unable to load services",

                            message:
                                getServiceErrorMessage(error),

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
                        ? "Try changing or clearing your filters."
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

            {!isLoading &&
                !isError &&
                filteredServices.length > 0 && (

                    <AppTablePagination

                        page={currentPage}

                        pageSize={pageSize}

                        totalItems={filteredServices.length}

                        onPageChange={setPage}

                        onPageSizeChange={size => {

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

                    onClose={() =>
                        setDeletingService(null)
                    }

                />

            )}

        </div>
    );
}