import { useMemo, useRef, useState } from "react";

import {
    Building2,
    Layers3,
    Gem,
    RefreshCw,
    Trash2,
    MoreHorizontal,
    Copy,
    ExternalLink,
    type LucideIcon,
} from "lucide-react";

import { Link } from "react-router-dom";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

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
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    useGetAivenOrganizationsQuery,
    useSyncAivenOrganizationMutation,
} from "../services/aivenOrganizationApi";

import type {
    AivenOrganization,
} from "../types/aivenOrganization.types";

import {
    DeleteOrganizationDialog,
} from "../components/DeleteOrganizationDialog";


const EMPTY_ORGANIZATIONS: AivenOrganization[] = [];


// =============================================================
// STATISTICS CARD
// =============================================================

interface OrganizationStatCardProps {

    title: string;

    value: number;

    icon: LucideIcon;

    iconClassName: string;

    loading?: boolean;

}


function OrganizationStatCard({

    title,

    value,

    icon: Icon,

    iconClassName,

    loading = false,

}: OrganizationStatCardProps) {

    return (

        <div className="
            flex items-center gap-3
            rounded-lg border
            bg-card px-4 py-3
        ">

            <div className={`
                flex size-10 shrink-0
                items-center justify-center
                rounded-md
                ${iconClassName}
            `}>

                <Icon className="size-5" />

            </div>


            <div className="min-w-0 space-y-0.5">

                <p className="text-xs font-medium text-muted-foreground">

                    {title}

                </p>


                {loading ? (

                    <div className="
                        h-7 w-12 animate-pulse
                        rounded bg-muted
                    " />

                ) : (

                    <p className="
                        text-2xl font-semibold
                        leading-7 tracking-tight
                        tabular-nums
                    ">

                        {value}

                    </p>

                )}

            </div>

        </div>

    );

}


// =============================================================
// TIER BADGE
// =============================================================

function OrganizationTier({

    tier,

}: {

    tier: string | null;

}) {

    const normalized = tier?.trim().toLowerCase();

    const isFree = normalized === "free";

    return (

        <span className={`
            inline-flex items-center
            rounded px-2 py-0.5
            text-[11px] font-semibold uppercase
            ${isFree
                ? "bg-green-500/10 text-green-700 dark:text-green-400"
                : normalized
                    ? "bg-violet-500/10 text-violet-700 dark:text-violet-400"
                    : "bg-muted text-muted-foreground"
            }
        `}>

            {tier || "Unknown"}

        </span>

    );

}


// =============================================================
// DATE FORMAT
// =============================================================

function formatDateTime(

    value?: string | null,

): string {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-IN", {

        dateStyle: "medium",

        timeStyle: "short",

        timeZone: "Asia/Kolkata",

    }).format(date);

}


// =============================================================
// ERROR HANDLING
// =============================================================

function getErrorMessage(error: unknown): string {

    if (error instanceof Error) {

        return error.message;

    }

    if (typeof error === "object" && error !== null) {

        const response = error as {

            status?: number | string;

            error?: string;

            data?: {

                message?: string;

            };

        };

        if (typeof response.data?.message === "string") {

            return response.data.message;

        }

        if (response.status === "FETCH_ERROR") {

            return "Unable to connect to the backend";

        }

        if (typeof response.error === "string") {

            return response.error;

        }

        if (response.status) {

            return `Request failed (${response.status})`;

        }

    }

    return "Something went wrong. Please try again.";

}


// =============================================================
// ORGANIZATIONS PAGE
// =============================================================

export default function OrganizationsPage() {

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);


    const [syncingOrganizationId, setSyncingOrganizationId] =
        useState<string | null>(null);


    const [deletingOrganization, setDeletingOrganization] =
        useState<AivenOrganization | null>(null);


    const syncing = useRef(false);


    // =========================================================
    // GET ALL ORGANIZATIONS
    // =========================================================

    const {

        currentData,

        isLoading,

        isFetching,

        isError,

        error,

        refetch,

    } = useGetAivenOrganizationsQuery();


    const organizations =
        currentData ?? EMPTY_ORGANIZATIONS;


    // =========================================================
    // SYNC MUTATION
    // =========================================================

    const [

        syncOrganization,

        { isLoading: isSyncing },

    ] = useSyncAivenOrganizationMutation();


    const busy =
        isSyncing || deletingOrganization !== null;


    // =========================================================
    // STATISTICS
    // =========================================================

    const statistics = useMemo(() => {

        const free = organizations.filter(

            (organization) =>
                organization.tier?.trim().toLowerCase() === "free",

        ).length;


        const other = organizations.filter(

            (organization) => {

                const tier =
                    organization.tier?.trim().toLowerCase();

                return Boolean(tier) && tier !== "free";

            },

        ).length;


        return {

            total: organizations.length,

            free,

            other,

        };

    }, [organizations]);


    // =========================================================
    // SEARCH
    // =========================================================

    const filteredOrganizations = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        if (!keyword) return organizations;

        return organizations.filter((organization) =>

            [

                organization.organizationName,

                organization.organizationId,

                organization.accountId,

                organization.tier,

            ].some((value) =>

                value?.toLowerCase().includes(keyword),

            ),

        );

    }, [organizations, search]);


    // =========================================================
    // PAGINATION
    // =========================================================

    const pageCount = Math.max(

        1,

        Math.ceil(
            filteredOrganizations.length / pageSize,
        ),

    );


    const currentPage = Math.min(page, pageCount);


    const visibleOrganizations =
        filteredOrganizations.slice(

            (currentPage - 1) * pageSize,

            currentPage * pageSize,

        );


    // =========================================================
    // SYNC ORGANIZATION
    // =========================================================

    async function handleSync(
        organization: AivenOrganization,
    ) {

        if (busy || syncing.current) return;

        syncing.current = true;

        setSyncingOrganizationId(
            organization.organizationId,
        );

        try {

            const result = await syncOrganization({

                organizationId:
                    organization.organizationId,

            }).unwrap();


            if (result.status === "SUCCESS") {

                toast.success(

                    "Organization synchronized",

                    {

                        description:
                            `${result.resources.projects} projects and `
                            + `${result.resources.services} services processed.`,

                    },

                );

            } else if (result.status === "PARTIAL_SUCCESS") {

                toast.warning(

                    "Synchronization partially completed",

                    {

                        description: result.message,

                    },

                );

            } else {

                toast.error(

                    result.message
                    || "Organization synchronization failed",

                );

            }

        } catch (error) {

            toast.error(getErrorMessage(error));

        } finally {

            syncing.current = false;

            setSyncingOrganizationId(null);

        }

    }


    // =========================================================
    // COPY ORGANIZATION ID
    // =========================================================

    async function handleCopyId(
        organizationId: string,
    ) {

        try {

            await navigator.clipboard.writeText(
                organizationId,
            );

            toast.success("Organization ID copied");

        } catch {

            toast.error("Unable to copy organization ID");

        }

    }


    // =========================================================
    // TABLE COLUMNS
    // =========================================================

    const columns: AppTableColumn<AivenOrganization>[] = [

        // ORGANIZATION NAME

        {

            id: "organizationName",

            header: "Organization Name",

            cell: (organization) => (

                <div className="flex items-center gap-2.5">

                    <div className="
                        flex size-8 shrink-0
                        items-center justify-center
                        rounded-md
                        bg-blue-500/10
                        text-blue-700 dark:text-blue-400
                    ">

                        <Building2 className="size-4" />

                    </div>


                    <div className="min-w-0">

                        <Link

                            to={aivenPaths.organizationDetails(
                                organization.organizationId,
                            )}

                            className="
                                text-sm font-medium
                                text-primary hover:underline
                            "

                        >

                            {organization.organizationName
                                || organization.organizationId}

                        </Link>

                    </div>

                </div>

            ),

        },


        // ORGANIZATION ID

        {

            id: "organizationId",

            header: "Organization ID",

            cell: (organization) => (

                <div className="flex items-center gap-1">

                    <span

                        className="font-mono text-xs"

                        title={organization.organizationId}

                    >

                        {organization.organizationId}

                    </span>


                    <Button

                        variant="ghost"

                        size="icon"

                        className="size-6 shrink-0"

                        title="Copy organization ID"

                        aria-label="Copy organization ID"

                        onClick={() =>
                            handleCopyId(
                                organization.organizationId,
                            )
                        }

                    >

                        <Copy className="size-3 text-muted-foreground" />

                    </Button>

                </div>

            ),

        },


        // ACCOUNT ID

        {

            id: "accountId",

            header: "Account ID",

            cell: (organization) => (

                <span className="font-mono text-xs">

                    {organization.accountId || "—"}

                </span>

            ),

        },


        // TIER

        {

            id: "tier",

            header: "Tier",

            cell: (organization) => (

                <OrganizationTier tier={organization.tier} />

            ),

        },


        // CREATED AT

        {

            id: "createdAt",

            header: "Created At",

            cell: (organization) => (

                <span className="whitespace-nowrap text-xs">

                    {formatDateTime(organization.createdAt)}

                </span>

            ),

        },


        // LAST SYNCHRONIZED

        {

            id: "syncedAt",

            header: "Last Synced",

            cell: (organization) => (

                <span className="whitespace-nowrap text-xs">

                    {formatDateTime(organization.syncedAt)}

                </span>

            ),

        },

    ];


    // =========================================================
    // PAGE RENDER
    // =========================================================

    return (

        <div className="space-y-4">


            {/* PAGE HEADER */}

            <AppPageHeader

                title="Organizations"

                breadcrumb="Aiven / Organizations"

                icon={<Building2 className="size-5" />}

            />


            {/* ORGANIZATION STATISTICS */}

            {(!isError || currentData !== undefined) && (

                <div className="
                    grid grid-cols-1 gap-3
                    sm:grid-cols-2 lg:grid-cols-3
                ">

                    <OrganizationStatCard

                        title="Total Organizations"

                        value={statistics.total}

                        icon={Building2}

                        loading={isLoading}

                        iconClassName="
                            bg-blue-500/10
                            text-blue-700 dark:text-blue-400
                        "

                    />


                    <OrganizationStatCard

                        title="Free Tier"

                        value={statistics.free}

                        icon={Layers3}

                        loading={isLoading}

                        iconClassName="
                            bg-green-500/10
                            text-green-700 dark:text-green-400
                        "

                    />


                    <OrganizationStatCard

                        title="Other Tiers"

                        value={statistics.other}

                        icon={Gem}

                        loading={isLoading}

                        iconClassName="
                            bg-violet-500/10
                            text-violet-700 dark:text-violet-400
                        "

                    />

                </div>

            )}


            {/* TABLE TOOLBAR */}

            <AppTableToolbar

                search={search}

                onSearchChange={(value) => {

                    setSearch(value);

                    setPage(1);

                }}

                searchPlaceholder="Search organizations..."

                onRefresh={() => refetch()}

                isRefreshing={isFetching}

            />


            {/* ORGANIZATIONS TABLE */}

            <AppDataTable

                data={visibleOrganizations}

                columns={columns}

                getRowId={(organization) => organization.id}

                isLoading={isLoading}

                isFetching={isFetching}

                error={

                    isError

                        ? {

                            title: "Unable to load organizations",

                            message: getErrorMessage(error),

                            retryable: true,

                        }

                        : null

                }

                onRetry={() => refetch()}

                emptyTitle={

                    search.trim()

                        ? "No matching organizations"

                        : "No organizations found"

                }

                emptyDescription={

                    search.trim()

                        ? "Try changing your search."

                        : "Add or synchronize an Aiven account to import organizations."

                }

                emptyActions={

                    search.trim() ? (

                        <Button

                            variant="outline"

                            size="sm"

                            onClick={() => {

                                setSearch("");

                                setPage(1);

                            }}

                        >

                            Clear Search

                        </Button>

                    ) : undefined

                }


                /* ROW ACTIONS */

                rowActions={(organization) => (

                    <div className="flex items-center gap-1">

                        {/* QUICK SYNC */}

                        <Button

                            variant="ghost"

                            size="icon"

                            className="size-8"

                            disabled={busy || isError}

                            title="Sync organization"

                            aria-label="Sync organization"

                            onClick={() =>
                                handleSync(organization)
                            }

                        >

                            <RefreshCw className={`
                                size-4 text-muted-foreground
                                ${syncingOrganizationId ===
                                    organization.organizationId
                                    ? "animate-spin text-primary"
                                    : ""
                                }
                            `} />

                        </Button>


                        {/* MORE ACTIONS */}

                        <DropdownMenu>

                            <DropdownMenuTrigger asChild>

                                <Button

                                    variant="ghost"

                                    size="icon"

                                    className="size-8"

                                    aria-label="Organization actions"

                                >

                                    <MoreHorizontal className="size-4" />

                                </Button>

                            </DropdownMenuTrigger>


                            <DropdownMenuContent

                                align="end"

                                className="w-48"

                            >

                                <DropdownMenuItem asChild>

                                    <Link

                                        to={aivenPaths.organizationDetails(
                                            organization.organizationId,
                                        )}

                                    >

                                        <ExternalLink className="size-4" />

                                        View Details

                                    </Link>

                                </DropdownMenuItem>


                                <DropdownMenuItem

                                    disabled={busy || isError}

                                    onClick={() =>
                                        handleSync(organization)
                                    }

                                >

                                    <RefreshCw className="size-4" />

                                    Sync Organization

                                </DropdownMenuItem>


                                <DropdownMenuItem

                                    onClick={() =>
                                        handleCopyId(
                                            organization.organizationId,
                                        )
                                    }

                                >

                                    <Copy className="size-4" />

                                    Copy Organization ID

                                </DropdownMenuItem>


                                <DropdownMenuSeparator />


                                <DropdownMenuItem

                                    disabled={busy || isError}

                                    className="
                                        text-destructive
                                        focus:bg-destructive/10
                                        focus:text-destructive
                                    "

                                    onClick={() => {

                                        if (syncing.current) return;

                                        setDeletingOrganization(
                                            organization,
                                        );

                                    }}

                                >

                                    <Trash2 className="size-4" />

                                    Delete Organization

                                </DropdownMenuItem>

                            </DropdownMenuContent>

                        </DropdownMenu>

                    </div>

                )}

            />


            {/* PAGINATION */}

            {filteredOrganizations.length > 0 && (

                <AppTablePagination

                    page={currentPage}

                    pageSize={pageSize}

                    totalItems={
                        filteredOrganizations.length
                    }

                    onPageChange={setPage}

                    onPageSizeChange={(size) => {

                        setPageSize(size);

                        setPage(1);

                    }}

                />

            )}


            {/* DELETE ORGANIZATION DIALOG */}

            {deletingOrganization && (

                <DeleteOrganizationDialog

                    key={deletingOrganization.organizationId}

                    open={true}

                    organization={deletingOrganization}

                    onClose={() =>
                        setDeletingOrganization(null)
                    }

                />

            )}

        </div>

    );

}