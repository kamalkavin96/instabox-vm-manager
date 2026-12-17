import { useState } from "react";

import {
    useParams,
    useSearchParams,
} from "react-router-dom";

import {
    LayoutDashboard,
    FolderTree,
    Server,
    Settings,
    Users,
    CreditCard,
    Activity,
    SlidersHorizontal,
} from "lucide-react";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import { Skeleton } from "@/components/ui/skeleton";

import AtlasBreadcrumb from "../../common/components/AtlasBreadcrumb";
import AtlasErrorState from "../../common/components/AtlasErrorState";
import AtlasPendingFeature from "../../common/components/AtlasPendingFeature";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import AtlasOrganizationDetailsHeader from "../components/AtlasOrganizationDetailsHeader";
import DeleteAtlasOrganizationDialog from "../components/DeleteAtlasOrganizationDialog";

import AtlasOrganizationOverviewTab from "../tabs/AtlasOrganizationOverviewTab";
import AtlasOrganizationProjectsTab from "../tabs/AtlasOrganizationProjectsTab";
import AtlasOrganizationClustersTab from "../tabs/AtlasOrganizationClustersTab";
import AtlasOrganizationConfigurationTab from "../tabs/AtlasOrganizationConfigurationTab";
import AtlasOrganizationManagementTab from "../tabs/AtlasOrganizationManagementTab";

import {
    useAtlasOrganizationDetails,
} from "../hooks/useAtlasOrganizationDetails";

const ORGANIZATION_TABS = [
    {
        value: "overview",
        label: "Overview",
        icon: LayoutDashboard,
    },
    {
        value: "projects",
        label: "Projects",
        icon: FolderTree,
    },
    {
        value: "clusters",
        label: "Clusters",
        icon: Server,
    },
    {
        value: "configuration",
        label: "Configuration",
        icon: Settings,
    },
    {
        value: "access",
        label: "Access",
        icon: Users,
    },
    {
        value: "billing",
        label: "Billing",
        icon: CreditCard,
    },
    {
        value: "activity",
        label: "Activity",
        icon: Activity,
    },
    {
        value: "management",
        label: "Management",
        icon: SlidersHorizontal,
    },
] as const;

// ============================================================
// LOADING SKELETON
// ============================================================

function OrganizationDetailsSkeleton() {

    return (
        <div className="space-y-6">

            <Skeleton className="h-5 w-72" />

            <Skeleton className="h-24 w-full" />

            <Skeleton className="h-10 w-full" />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

                {Array.from({ length: 3 }).map((_, index) => (

                    <Skeleton
                        key={index}
                        className="h-28 w-full"
                    />

                ))}

            </div>

            <div className="grid gap-4 lg:grid-cols-2">

                <Skeleton className="h-72 w-full" />

                <Skeleton className="h-72 w-full" />

            </div>

        </div>
    );
}

// ============================================================
// ORGANIZATION DETAILS CONTENT
// ============================================================

function OrganizationDetailsContent({
    organizationId,
}: {
    organizationId: string;
}) {

    const state = useAtlasOrganizationDetails(
        organizationId,
    );

    const [searchParams, setSearchParams] =
        useSearchParams();

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const requestedTab = searchParams.get("tab");

    const activeTab = ORGANIZATION_TABS.some(
        tab => tab.value === requestedTab,
    )
        ? requestedTab!
        : "overview";

    const handleTabChange = (value: string) => {

        setSearchParams(previous => {

            const next = new URLSearchParams(previous);

            if (value === "overview") {

                next.delete("tab");

            } else {

                next.set("tab", value);

            }

            return next;

        }, { replace: true });
    };

    // ========================================================
    // LOADING STATE
    // ========================================================

    if (
        state.organizationQuery.isLoading
        || (
            state.organizationQuery.isFetching
            && !state.organization
        )
    ) {

        return <OrganizationDetailsSkeleton />;

    }

    // ========================================================
    // ERROR STATE
    // ========================================================

    if (
        state.organizationQuery.isError
        || !state.organization
    ) {

        return (
            <AtlasErrorState
                title="Unable to load Atlas organization"
                error={state.organizationQuery.error}
                isRetrying={state.organizationQuery.isFetching}
                onRetry={() =>
                    void state.organizationQuery.refetch()
                }
            />
        );
    }

    const organization = state.organization;

    const openDelete = () => {

        state.clearDeleteError();
        setDeleteOpen(true);

    };

    return (
        <div className="min-w-0 space-y-6">

            <AtlasBreadcrumb
                items={[
                    {
                        label: "Accounts",
                        path: ATLAS_ROUTES.ACCOUNTS,
                    },
                    {
                        label:
                            state.account?.accountName
                            || "Account",
                        path: ATLAS_ROUTES.ACCOUNT_DETAILS(
                            organization.accountId,
                        ),
                    },
                    {
                        label: "Organizations",
                        path: ATLAS_ROUTES.ORGANIZATIONS,
                    },
                    {
                        label: organization.organizationName,
                    },
                ]}
            />

            <AtlasOrganizationDetailsHeader
                organization={organization}
                isRefreshing={state.isRefreshing}
                isSyncing={state.isSyncing}
                isBusy={state.isBusy}
                syncDisabled={state.syncDisabled}
                onRefresh={state.handleRefresh}
                onSync={state.handleSync}
            />

            {state.accountQuery.isError && (

                <AtlasErrorState
                    title="Parent account unavailable"
                    error={state.accountQuery.error}
                    isRetrying={state.accountQuery.isFetching}
                    onRetry={() =>
                        void state.accountQuery.refetch()
                    }
                />

            )}

            <Tabs
                value={activeTab}
                onValueChange={handleTabChange}
                className="space-y-6"
            >

                <div className="overflow-x-auto">

                    <TabsList className="h-auto min-w-max justify-start">

                        {ORGANIZATION_TABS.map(tab => {

                            const Icon = tab.icon;

                            return (
                                <TabsTrigger
                                    key={tab.value}
                                    value={tab.value}
                                    className="gap-2 px-4 py-2"
                                >

                                    <Icon className="size-4" />

                                    {tab.label}

                                </TabsTrigger>
                            );
                        })}

                    </TabsList>

                </div>

                {/* =========================================
                    OVERVIEW
                ========================================== */}

                <TabsContent value="overview">

                    {state.summaryQuery.isError && (

                        <div className="mb-4">

                            <AtlasErrorState
                                title="Organization statistics unavailable"
                                error={state.summaryQuery.error}
                                isRetrying={state.summaryQuery.isFetching}
                                onRetry={() =>
                                    void state.summaryQuery.refetch()
                                }
                            />

                        </div>

                    )}

                    <AtlasOrganizationOverviewTab
                        organization={organization}
                        account={state.account}
                        summary={
                            state.summaryQuery.isError
                                ? undefined
                                : state.summary
                        }
                        isLoading={
                            state.summaryQuery.isLoading
                            || (
                                state.summaryQuery.isFetching
                                && !state.summary
                            )
                        }
                    />

                </TabsContent>

                {/* =========================================
                    PROJECTS
                ========================================== */}

                <TabsContent value="projects">

                    <AtlasOrganizationProjectsTab
                        accountId={organization.accountId}
                        organizationId={organization.id}
                    />

                </TabsContent>

                {/* =========================================
                    CLUSTERS
                ========================================== */}

                <TabsContent value="clusters">

                    <AtlasOrganizationClustersTab
                        accountId={organization.accountId}
                        organizationId={organization.id}
                    />

                </TabsContent>

                {/* =========================================
                    CONFIGURATION
                ========================================== */}

                <TabsContent value="configuration">

                    <AtlasOrganizationConfigurationTab
                        organization={organization}
                        account={state.account}
                    />

                </TabsContent>

                {/* =========================================
                    ACCESS
                ========================================== */}

                <TabsContent value="access">

                    <AtlasPendingFeature
                        title="Organization Access Management"
                        description="Manage organization users, invitations, teams and access roles."
                        icon={Users}
                        features={[
                            "Organization Users",
                            "User Invitations",
                            "Teams",
                            "Organization Roles",
                            "API Keys",
                            "Service Accounts",
                        ]}
                    />

                </TabsContent>

                {/* =========================================
                    BILLING
                ========================================== */}

                <TabsContent value="billing">

                    <AtlasPendingFeature
                        title="Organization Billing"
                        description="Monitor organization-level billing, invoices and resource usage."
                        icon={CreditCard}
                        features={[
                            "Billing Overview",
                            "Invoices",
                            "Usage",
                            "Cost Breakdown",
                            "Billing Alerts",
                        ]}
                    />

                </TabsContent>

                {/* =========================================
                    ACTIVITY
                ========================================== */}

                <TabsContent value="activity">

                    <AtlasPendingFeature
                        title="Organization Activity"
                        description="Inspect organization events, alerts and resource management activity."
                        icon={Activity}
                        features={[
                            "Activity Feed",
                            "Organization Events",
                            "Alerts",
                            "User Activity",
                        ]}
                    />

                </TabsContent>

                {/* =========================================
                    MANAGEMENT
                ========================================== */}

                <TabsContent value="management">

                    <AtlasOrganizationManagementTab
                        organization={organization}
                        isBusy={state.isBusy}
                        isSyncing={state.isSyncing}
                        syncDisabled={state.syncDisabled}
                        deleteDisabled={state.deleteDisabled}
                        onSync={state.handleSync}
                        onDelete={openDelete}
                    />

                </TabsContent>

            </Tabs>

            <DeleteAtlasOrganizationDialog
                open={deleteOpen}
                organization={organization}
                isDeleting={state.isDeleting}
                error={state.deleteError}
                onOpenChange={open => {

                    if (!state.isDeleting) {

                        setDeleteOpen(open);

                    }

                }}
                onConfirm={state.handleDelete}
            />

        </div>
    );
}

// ============================================================
// MAIN PAGE
// ============================================================

export default function AtlasOrganizationDetailsPage() {

    const { organizationId } = useParams<{
        organizationId: string;
    }>();

    if (!organizationId?.trim()) {

        return (
            <AtlasErrorState
                title="Invalid Atlas Organization"
                description="An organization identifier is required."
            />
        );
    }

    return (
        <OrganizationDetailsContent
            key={organizationId}
            organizationId={organizationId}
        />
    );
}
