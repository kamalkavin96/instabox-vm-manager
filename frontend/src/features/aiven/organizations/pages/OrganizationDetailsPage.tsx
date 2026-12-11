import { useRef, useState } from "react";

import {
    Building2,
    ArrowLeft,
    RefreshCw,
    Trash2,
    LayoutDashboard,
    Users,
    FolderKanban,
    Server,
    CircleAlert,
    type LucideIcon,
} from "lucide-react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import {
    AIVEN_PATHS,
} from "../../constants/aiven.paths";

import {
    useGetAivenOrganizationQuery,
    useSyncAivenOrganizationMutation,
} from "../services/aivenOrganizationApi";

import {
    OrganizationOverview,
    OrganizationTierBadge,
} from "../components/OrganizationOverview";

import {
    OrganizationResourceTab,
} from "../components/OrganizationResourceTab";

import {
    DeleteOrganizationDialog,
} from "../components/DeleteOrganizationDialog";

import {
    OrganizationProjectsTab,
} from "../components/OrganizationProjectsTab";

import {
    ServiceResourceTab,
} from "../../services/components/ServiceResourceTab";

// =============================================================
// TAB CONFIGURATION
// =============================================================

type OrganizationTab =
    | "overview"
    | "accounts"
    | "projects"
    | "services";


const ORGANIZATION_TABS: {
    value: OrganizationTab;
    label: string;
    icon: LucideIcon;
}[] = [
        {
            value: "overview",
            label: "Overview",
            icon: LayoutDashboard,
        },
        {
            value: "accounts",
            label: "Accounts",
            icon: Users,
        },
        {
            value: "projects",
            label: "Projects",
            icon: FolderKanban,
        },
        {
            value: "services",
            label: "Services",
            icon: Server,
        },
    ];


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
// LOADING STATE
// =============================================================

function OrganizationDetailsLoading() {
    return (
        <div className="space-y-4">

            <div className="h-10 animate-pulse rounded-md bg-muted" />

            <div className="
                grid grid-cols-1 gap-4
                xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]
            ">
                <div className="
                    h-80 animate-pulse rounded-lg
                    border bg-muted/50
                " />

                <div className="
                    h-80 animate-pulse rounded-lg
                    border bg-muted/50
                " />
            </div>

        </div>
    );
}


// =============================================================
// ORGANIZATION DETAILS PAGE
// =============================================================

export default function OrganizationDetailsPage() {

    const navigate = useNavigate();

    const { organizationId } = useParams<{
        organizationId: string;
    }>();

    const [activeTab, setActiveTab] =
        useState<OrganizationTab>("overview");

    const [deleteDialogOpen, setDeleteDialogOpen] =
        useState(false);

    const syncing = useRef(false);


    // =========================================================
    // ORGANIZATION QUERY
    // =========================================================

    const {
        currentData: organization,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenOrganizationQuery(
        organizationId ?? "",
        {
            skip: !organizationId,
        },
    );


    // =========================================================
    // SYNC MUTATION
    // =========================================================

    const [
        syncOrganization,
        { isLoading: isSyncing },
    ] = useSyncAivenOrganizationMutation();

    const busy = isSyncing || deleteDialogOpen;


    async function handleSync() {

        if (
            !organizationId
            || busy
            || syncing.current
        ) return;

        syncing.current = true;

        try {
            const result = await syncOrganization({
                organizationId,
            }).unwrap();

            if (result.status === "SUCCESS") {

                toast.success(
                    "Organization synchronized successfully",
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

        }
    }


    // =========================================================
    // DELETE SUCCESS
    // =========================================================

    function handleDeleted() {
        setDeleteDialogOpen(false);

        navigate(AIVEN_PATHS.ORGANIZATIONS, {
            replace: true,
        });
    }


    // =========================================================
    // PAGE RENDER
    // =========================================================

    return (
        <div className="space-y-4">

            {/* PAGE HEADER */}

            <AppPageHeader

                title={
                    organization?.organizationName
                    || organization?.organizationId
                    || "Organization Details"
                }

                breadcrumb="Aiven / Organizations / Details"

                icon={<Building2 className="size-5" />}

                metadata={
                    organization ? (
                        <div className="flex items-center gap-2">

                            <OrganizationTierBadge
                                tier={organization.tier}
                            />

                            {isFetching && !isLoading && (
                                <span className="
                                    flex items-center gap-1
                                    text-xs text-muted-foreground
                                ">
                                    <RefreshCw className="size-3 animate-spin" />
                                    Refreshing
                                </span>
                            )}

                        </div>
                    ) : undefined
                }

                actions={
                    <div className="flex flex-wrap items-center gap-2">

                        {/* BACK */}

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                                navigate(AIVEN_PATHS.ORGANIZATIONS)
                            }
                        >
                            <ArrowLeft className="size-4" />
                            Back
                        </Button>


                        {organization && (
                            <>

                                {/* REFRESH */}

                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="size-8"
                                    title="Refresh organization"
                                    aria-label="Refresh organization"
                                    disabled={busy || isFetching}
                                    onClick={() => refetch()}
                                >
                                    <RefreshCw className={`
                                        size-3.5
                                        ${isFetching ? "animate-spin" : ""}
                                    `} />
                                </Button>


                                {/* DELETE */}

                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="
                                        text-destructive
                                        hover:bg-destructive/10
                                        hover:text-destructive
                                    "
                                    disabled={busy || isError}
                                    onClick={() =>
                                        setDeleteDialogOpen(true)
                                    }
                                >
                                    <Trash2 className="size-3.5" />
                                    Delete
                                </Button>


                                {/* SYNC */}

                                <Button
                                    size="sm"
                                    disabled={busy || isError}
                                    onClick={handleSync}
                                >
                                    <RefreshCw className={`
                                        size-3.5
                                        ${isSyncing ? "animate-spin" : ""}
                                    `} />

                                    {isSyncing
                                        ? "Synchronizing..."
                                        : "Sync Organization"}
                                </Button>

                            </>
                        )}

                    </div>
                }

            />


            {/* MISSING ORGANIZATION ID */}

            {!organizationId ? (

                <div className="rounded-lg border p-6">

                    <p className="text-sm text-destructive">
                        Organization ID is required.
                    </p>

                </div>

            ) : isLoading ? (

                <OrganizationDetailsLoading />

            ) : isError ? (

                /* ERROR STATE */

                <div className="
                    flex min-h-48 flex-col
                    items-center justify-center
                    gap-3 rounded-lg border bg-card p-6
                ">

                    <div className="
                        flex size-10 items-center justify-center
                        rounded-md bg-destructive/10
                    ">
                        <CircleAlert className="size-5 text-destructive" />
                    </div>

                    <div className="space-y-1 text-center">

                        <p className="text-sm font-semibold">
                            Unable to load organization
                        </p>

                        <p className="text-xs text-muted-foreground">
                            {getErrorMessage(error)}
                        </p>

                    </div>

                    <Button
                        variant="outline"
                        size="sm"
                        disabled={isFetching}
                        onClick={() => refetch()}
                    >
                        <RefreshCw className={`
                            size-3.5
                            ${isFetching ? "animate-spin" : ""}
                        `} />

                        Retry
                    </Button>

                </div>

            ) : organization ? (

                /* ORGANIZATION TABS */

                <Tabs
                    value={activeTab}
                    onValueChange={(value) =>
                        setActiveTab(value as OrganizationTab)
                    }
                    className="space-y-4"
                >

                    <div className="overflow-x-auto border-b">

                        <TabsList className="
                            h-auto w-max min-w-full
                            justify-start gap-4
                            rounded-none bg-transparent p-0
                        ">

                            {ORGANIZATION_TABS.map((tab) => {

                                const Icon = tab.icon;

                                return (
                                    <TabsTrigger
                                        key={tab.value}
                                        value={tab.value}
                                        className="
                                            relative flex-none
                                            gap-2 rounded-none
                                            border-0 border-b-2
                                            border-transparent
                                            bg-transparent
                                            px-3 py-2.5
                                            text-sm font-medium
                                            text-muted-foreground
                                            shadow-none
                                            hover:text-foreground
                                            data-[state=active]:border-primary
                                            data-[state=active]:bg-transparent
                                            data-[state=active]:text-primary
                                            data-[state=active]:shadow-none
                                            dark:data-[state=active]:bg-transparent
                                        "
                                    >
                                        <Icon className="size-4" />
                                        {tab.label}
                                    </TabsTrigger>
                                );
                            })}

                        </TabsList>

                    </div>


                    {/* OVERVIEW */}

                    <TabsContent
                        value="overview"
                        className="mt-0"
                    >
                        <OrganizationOverview
                            organization={organization}
                        />
                    </TabsContent>


                    {/* ACCOUNTS */}

                    <TabsContent
                        value="accounts"
                        className="mt-0"
                    >
                        <OrganizationResourceTab
                            resource="accounts"
                        />
                    </TabsContent>


                    {/* PROJECTS */}

                    <TabsContent
                        value="projects"
                        className="mt-0"
                    >
                        <OrganizationProjectsTab
                            key={organization.organizationId}
                            organizationId={organization.organizationId}
                        />
                    </TabsContent>

                    {/* SERVICES */}

                    <TabsContent
                        value="services"
                        className="mt-0"
                    >
                        <ServiceResourceTab
                            key={organization.organizationId}
                            scope="organization"
                            organizationId={organization.organizationId}
                        />
                    </TabsContent>

                </Tabs>

            ) : (

                <div className="rounded-lg border bg-card p-6">

                    <p className="text-sm text-muted-foreground">
                        Organization not found.
                    </p>

                </div>

            )}


            {/* DELETE ORGANIZATION DIALOG */}

            {organization && deleteDialogOpen && (

                <DeleteOrganizationDialog
                    key={organization.organizationId}
                    open={true}
                    organization={organization}
                    onClose={() =>
                        setDeleteDialogOpen(false)
                    }
                    onDeleted={handleDeleted}
                />

            )}

        </div>
    );
}