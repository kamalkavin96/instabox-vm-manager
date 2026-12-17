import { useState } from "react";

import {
    useParams,
    useSearchParams,
} from "react-router-dom";

import {
    LayoutDashboard,
    Settings,
    Database,
    ChartNoAxesCombined,
    HardDrive,
    Wrench,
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

import AtlasClusterDetailsHeader from "../components/AtlasClusterDetailsHeader";
import DeleteAtlasClusterDialog from "../components/DeleteAtlasClusterDialog";

import AtlasClusterOverviewTab from "../tabs/AtlasClusterOverviewTab";
import AtlasClusterConfigurationTab from "../tabs/AtlasClusterConfigurationTab";
import AtlasClusterConnectionsTab from "../tabs/AtlasClusterConnectionsTab";
import AtlasClusterManagementTab from "../tabs/AtlasClusterManagementTab";

import {
    useAtlasClusterDetails,
} from "../hooks/useAtlasClusterDetails";

const CLUSTER_TABS = [
    {
        value: "overview",
        label: "Overview",
        icon: LayoutDashboard,
    },
    {
        value: "configuration",
        label: "Configuration",
        icon: Settings,
    },
    {
        value: "connections",
        label: "Connections",
        icon: Database,
    },
    {
        value: "monitoring",
        label: "Monitoring",
        icon: ChartNoAxesCombined,
    },
    {
        value: "backup",
        label: "Backup",
        icon: HardDrive,
    },
    {
        value: "maintenance",
        label: "Maintenance",
        icon: Wrench,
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

function ClusterDetailsSkeleton() {

    return (
        <div className="space-y-6">

            <Skeleton className="h-5 w-72" />

            <Skeleton className="h-24 w-full" />

            <Skeleton className="h-10 w-full" />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {Array.from({ length: 4 }).map((_, index) => (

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
// CLUSTER DETAILS CONTENT
// ============================================================

function ClusterDetailsContent({
    clusterId,
}: {
    clusterId: string;
}) {

    const state = useAtlasClusterDetails(clusterId);

    const [searchParams, setSearchParams] =
        useSearchParams();

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const requestedTab = searchParams.get("tab");

    const activeTab =
        CLUSTER_TABS.find(
            tab => tab.value === requestedTab,
        )?.value ?? "overview";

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
    // LOADING
    // ========================================================

    if (
        state.clusterQuery.isLoading
        || (
            state.clusterQuery.isFetching
            && !state.cluster
        )
    ) {

        return <ClusterDetailsSkeleton />;

    }

    // ========================================================
    // ERROR
    // ========================================================

    if (
        state.clusterQuery.isError
        || !state.cluster
    ) {

        return (
            <AtlasErrorState
                title="Unable to load Atlas cluster"
                error={state.clusterQuery.error}
                isRetrying={state.clusterQuery.isFetching}
                onRetry={() =>
                    void state.clusterQuery.refetch()
                }
            />
        );

    }

    const cluster = state.cluster;

    const openDelete = () => {

        if (state.deleteDisabled) {
            return;
        }

        state.clearDeleteError();
        setDeleteOpen(true);

    };

    const parentErrors = [
        {
            title: "Parent account unavailable",
            query: state.accountQuery,
        },
        {
            title: "Parent organization unavailable",
            query: state.organizationQuery,
        },
        {
            title: "Parent project unavailable",
            query: state.projectQuery,
        },
    ];

    return (
        <div className="min-w-0 space-y-6">

            {/* BREADCRUMB */}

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
                            cluster.accountId,
                        ),
                    },
                    {
                        label:
                            state.organization?.organizationName
                            || "Organization",
                        path: ATLAS_ROUTES.ORGANIZATION_DETAILS(
                            cluster.organizationId,
                        ),
                    },
                    {
                        label:
                            state.project?.projectName
                            || "Project",
                        path: ATLAS_ROUTES.PROJECT_DETAILS(
                            cluster.projectId,
                        ),
                    },
                    {
                        label: "Clusters",
                        path: ATLAS_ROUTES.CLUSTERS,
                    },
                    {
                        label: cluster.clusterName,
                    },
                ]}
            />

            {/* HEADER */}

            <AtlasClusterDetailsHeader
                cluster={cluster}
                isRefreshing={state.isRefreshing}
                isSyncing={state.isSyncing}
                isBusy={state.isBusy}
                syncDisabled={state.syncDisabled}
                onRefresh={state.handleRefresh}
                onSync={state.handleSync}
            />

            {/* PARENT RESOURCE ERRORS */}

            {parentErrors.map(({ title, query }) => (

                query.isError && (

                    <AtlasErrorState
                        key={title}
                        title={title}
                        error={query.error}
                        isRetrying={query.isFetching}
                        onRetry={() => {
                            void query.refetch();
                        }}
                    />

                )

            ))}

            {/* TABS */}

            <Tabs
                value={activeTab}
                onValueChange={handleTabChange}
                className="space-y-6"
            >

                <div className="overflow-x-auto">

                    <TabsList className="h-auto min-w-max justify-start">

                        {CLUSTER_TABS.map(tab => {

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

                {/* OVERVIEW */}

                <TabsContent value="overview">

                    {state.summaryQuery.isError && (

                        <div className="mb-4">

                            <AtlasErrorState
                                title="Cluster statistics unavailable"
                                error={state.summaryQuery.error}
                                isRetrying={state.summaryQuery.isFetching}
                                onRetry={() =>
                                    void state.summaryQuery.refetch()
                                }
                            />

                        </div>

                    )}

                    <AtlasClusterOverviewTab
                        cluster={cluster}
                        account={state.account}
                        organization={state.organization}
                        project={state.project}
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

                {/* CONFIGURATION */}

                <TabsContent value="configuration">

                    <AtlasClusterConfigurationTab
                        cluster={cluster}
                    />

                </TabsContent>

                {/* CONNECTIONS */}

                <TabsContent value="connections">

                    <AtlasClusterConnectionsTab
                        cluster={cluster}
                    />

                </TabsContent>

                {/* MONITORING */}

                <TabsContent value="monitoring">

                    <AtlasPendingFeature
                        title="Cluster Monitoring"
                        description="Monitor supported MongoDB Atlas infrastructure and database metrics."
                        icon={ChartNoAxesCombined}
                        features={[
                            "CPU Usage",
                            "Memory Usage",
                            "Disk Usage",
                            "Database Connections",
                            "Operations per Second",
                            "Query Performance",
                            "Replication Lag",
                            "Network Traffic",
                        ]}
                    />

                </TabsContent>

                {/* BACKUP */}

                <TabsContent value="backup">

                    <AtlasPendingFeature
                        title="Cluster Backup Management"
                        description="Manage supported Atlas backup and recovery operations."
                        icon={HardDrive}
                        features={[
                            "Backup Snapshots",
                            "Backup Policies",
                            "On-demand Snapshots",
                            "Restore Operations",
                            "Point-in-time Recovery",
                        ]}
                    />

                </TabsContent>

                {/* MAINTENANCE */}

                <TabsContent value="maintenance">

                    <AtlasPendingFeature
                        title="Maintenance Information"
                        description="Inspect supported maintenance and upgrade information."
                        icon={Wrench}
                        features={[
                            "Maintenance Windows",
                            "Scheduled Maintenance",
                            "Version Upgrades",
                            "Maintenance Notifications",
                        ]}
                    />

                </TabsContent>

                {/* ACTIVITY */}

                <TabsContent value="activity">

                    <AtlasPendingFeature
                        title="Cluster Activity"
                        description="Inspect cluster-related events, alerts and configuration changes."
                        icon={Activity}
                        features={[
                            "Cluster Events",
                            "Active Alerts",
                            "Configuration Changes",
                            "Deployment History",
                        ]}
                    />

                </TabsContent>

                {/* MANAGEMENT */}

                <TabsContent value="management">

                    <AtlasClusterManagementTab
                        cluster={cluster}
                        isBusy={state.isBusy}
                        isSyncing={state.isSyncing}
                        syncDisabled={state.syncDisabled}
                        deleteDisabled={state.deleteDisabled}
                        onSync={state.handleSync}
                        onDelete={openDelete}
                    />

                </TabsContent>

            </Tabs>

            {/* DELETE DIALOG */}

            <DeleteAtlasClusterDialog
                open={deleteOpen}
                cluster={cluster}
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

export default function AtlasClusterDetailsPage() {

    const { clusterId } = useParams<{
        clusterId: string;
    }>();

    if (!clusterId?.trim()) {

        return (
            <AtlasErrorState
                title="Invalid Atlas Cluster"
                description="A cluster identifier is required."
            />
        );
    }

    return (
        <ClusterDetailsContent
            key={clusterId}
            clusterId={clusterId}
        />
    );
}
