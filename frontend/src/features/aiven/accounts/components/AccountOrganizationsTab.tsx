import { useMemo, useRef, useState } from "react";

import {
    Building2,
    Layers3,
    Gem,
    RefreshCw,
    MoreHorizontal,
    Copy,
    ExternalLink,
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
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    useGetAivenAccountOrganizationsQuery,
} from "../services/aivenAccountApi";

import {
    useSyncAivenOrganizationMutation,
} from "../../organizations/services/aivenOrganizationApi";

import type {
    AivenAccountOrganization,
} from "../types/aivenAccount.types";


// =============================================================
// TYPES
// =============================================================

interface AccountOrganizationsTabProps {

    userId: string;

}

interface OrganizationStatCardProps {

    title: string;

    value: number;

    icon: LucideIcon;

    iconClassName: string;

    loading?: boolean;

}


// =============================================================
// CONSTANTS
// =============================================================

const EMPTY_ORGANIZATIONS: AivenAccountOrganization[] = [];

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {

    dateStyle: "medium",

    timeStyle: "short",

    timeZone: "Asia/Kolkata",

});


// =============================================================
// STATISTICS CARD
// =============================================================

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

            {tier?.trim() || "Unknown"}

        </span>

    );

}


// =============================================================
// DATE FORMAT
// =============================================================

function formatDateTime(value?: string | null): string {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return DATE_TIME_FORMATTER.format(date);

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
// ACCOUNT ORGANIZATIONS TAB
// =============================================================

export function AccountOrganizationsTab({

    userId,

}: AccountOrganizationsTabProps) {

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);

    const [
        syncingOrganizationId,
        setSyncingOrganizationId,
    ] = useState<string | null>(null);

    const syncing = useRef(false);


    // =========================================================
    // GET ACCOUNT ORGANIZATIONS
    // =========================================================

    const {

        currentData,

        isLoading,

        isFetching,

        isError,

        error,

        refetch,

    } = useGetAivenAccountOrganizationsQuery(

        userId,

        {

            skip: !userId,

            refetchOnMountOrArgChange: true,

            refetchOnReconnect: true,

        },

    );


    const organizations =
        currentData ?? EMPTY_ORGANIZATIONS;

    const initialLoading =
        isLoading || (isFetching && !currentData);


    // =========================================================
    // SYNC ORGANIZATION MUTATION
    // =========================================================

    const [

        syncOrganization,

        { isLoading: isSyncing },

    ] = useSyncAivenOrganizationMutation();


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
        organization: AivenAccountOrganization,
    ) {

        if (isSyncing || syncing.current || isError) return;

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
    // COPY ID
    // =========================================================

    async function handleCopyId(
        value: string,
        label: string = "Organization ID",
    ) {

        try {

            await navigator.clipboard.writeText(value);

            toast.success(`${label} copied`);

        } catch {

            toast.error(`Unable to copy ${label.toLowerCase()}`);

        }

    }


    // =========================================================
    // TABLE COLUMNS
    // =========================================================

    const columns: AppTableColumn<AivenAccountOrganization>[] = [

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

            id: "createTime",

            header: "Created At",

            cell: (organization) => (

                <span className="whitespace-nowrap text-xs">

                    {formatDateTime(organization.createTime)}

                </span>

            ),

        },


        // UPDATED AT

        {

            id: "updateTime",

            header: "Updated At",

            cell: (organization) => (

                <span className="whitespace-nowrap text-xs">

                    {formatDateTime(organization.updateTime)}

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
    // MISSING USER ID
    // =========================================================

    if (!userId) {

        return (

            <div className="rounded-lg border bg-card p-6">

                <p className="text-sm text-destructive">

                    Account user ID is required.

                </p>

            </div>

        );

    }


    // =========================================================
    // TAB RENDER
    // =========================================================

    return (

        <div className="space-y-4">


            {/* ============================================= */}
            {/* ORGANIZATION STATISTICS                       */}
            {/* ============================================= */}

            {(!isError || currentData !== undefined) && (

                <div className="
                    grid grid-cols-1 gap-3
                    sm:grid-cols-2 lg:grid-cols-3
                ">

                    <OrganizationStatCard

                        title="Total Organizations"

                        value={statistics.total}

                        icon={Building2}

                        loading={initialLoading}

                        iconClassName="
                            bg-blue-500/10
                            text-blue-700 dark:text-blue-400
                        "

                    />

                    <OrganizationStatCard

                        title="Free Tier"

                        value={statistics.free}

                        icon={Layers3}

                        loading={initialLoading}

                        iconClassName="
                            bg-green-500/10
                            text-green-700 dark:text-green-400
                        "

                    />

                    <OrganizationStatCard

                        title="Other Tiers"

                        value={statistics.other}

                        icon={Gem}

                        loading={initialLoading}

                        iconClassName="
                            bg-violet-500/10
                            text-violet-700 dark:text-violet-400
                        "

                    />

                </div>

            )}


            {/* ============================================= */}
            {/* TABLE TOOLBAR                                 */}
            {/* ============================================= */}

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


            {/* ============================================= */}
            {/* ORGANIZATIONS TABLE                           */}
            {/* ============================================= */}

            <AppDataTable

                data={visibleOrganizations}

                columns={columns}

                getRowId={(organization) =>
                    organization.organizationId
                }

                isLoading={initialLoading}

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

                        : "Synchronize this account to import its organizations."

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


                /* ========================================= */
                /* ROW ACTIONS                               */
                /* ========================================= */

                rowActions={(organization) => (

                    <div className="flex items-center gap-1">


                        {/* QUICK SYNC */}

                        <Button

                            variant="ghost"

                            size="icon"

                            className="size-8"

                            disabled={isSyncing || isError}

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


                                {/* VIEW DETAILS */}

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


                                {/* SYNC ORGANIZATION */}

                                <DropdownMenuItem

                                    disabled={isSyncing || isError}

                                    onClick={() =>
                                        handleSync(organization)
                                    }

                                >

                                    <RefreshCw className="size-4" />

                                    Sync Organization

                                </DropdownMenuItem>


                                <DropdownMenuSeparator />


                                {/* COPY ORGANIZATION ID */}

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


                                {/* COPY ACCOUNT ID */}

                                <DropdownMenuItem

                                    disabled={!organization.accountId}

                                    onClick={() => {

                                        if (organization.accountId) {

                                            handleCopyId(
                                                organization.accountId,
                                                "Account ID",
                                            );

                                        }

                                    }}

                                >

                                    <Copy className="size-4" />

                                    Copy Account ID

                                </DropdownMenuItem>

                            </DropdownMenuContent>

                        </DropdownMenu>

                    </div>

                )}

            />


            {/* ============================================= */}
            {/* PAGINATION                                    */}
            {/* ============================================= */}

            {!initialLoading
                && !isError
                && filteredOrganizations.length > 0 && (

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

        </div>

    );

}