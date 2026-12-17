import { useState } from "react";

import {
    useParams,
    useSearchParams,
} from "react-router-dom";

import {
    LayoutDashboard,
    Server,
    Settings,
    Users,
    ShieldCheck,
    Network,
    Bell,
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

import AtlasProjectDetailsHeader from "../components/AtlasProjectDetailsHeader";
import DeleteAtlasProjectDialog from "../components/DeleteAtlasProjectDialog";

import AtlasProjectOverviewTab from "../tabs/AtlasProjectOverviewTab";
import AtlasProjectClustersTab from "../tabs/AtlasProjectClustersTab";
import AtlasProjectConfigurationTab from "../tabs/AtlasProjectConfigurationTab";
import AtlasProjectManagementTab from "../tabs/AtlasProjectManagementTab";

import {
    useAtlasProjectDetails,
} from "../hooks/useAtlasProjectDetails";

const PROJECT_TABS = [
    {
        value: "overview",
        label: "Overview",
        icon: LayoutDashboard,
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
        value: "database-users",
        label: "Database Users",
        icon: Users,
    },
    {
        value: "network-access",
        label: "Network Access",
        icon: Network,
    },
    {
        value: "access",
        label: "Access",
        icon: ShieldCheck,
    },
    {
        value: "alerts",
        label: "Alerts",
        icon: Bell,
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

function ProjectDetailsSkeleton() {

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
// PROJECT DETAILS CONTENT
// ============================================================

function ProjectDetailsContent({
    projectId,
}: {
    projectId: string;
}) {

    const state = useAtlasProjectDetails(projectId);

    const [searchParams, setSearchParams] =
        useSearchParams();

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const requestedTab = searchParams.get("tab");

    const activeTab =
        PROJECT_TABS.find(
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
        state.projectQuery.isLoading
        || (
            state.projectQuery.isFetching
            && !state.project
        )
    ) {

        return <ProjectDetailsSkeleton />;

    }

    // ========================================================
    // ERROR
    // ========================================================

    if (
        state.projectQuery.isError
        || !state.project
    ) {

        return (
            <AtlasErrorState
                title="Unable to load Atlas project"
                error={state.projectQuery.error}
                isRetrying={state.projectQuery.isFetching}
                onRetry={() =>
                    void state.projectQuery.refetch()
                }
            />
        );

    }

    const project = state.project;

    const openDelete = () => {

        if (state.deleteDisabled) {
            return;
        }

        state.clearDeleteError();
        setDeleteOpen(true);

    };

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
                            project.accountId,
                        ),
                    },
                    {
                        label:
                            state.organization?.organizationName
                            || "Organization",
                        path: ATLAS_ROUTES.ORGANIZATION_DETAILS(
                            project.organizationId,
                        ),
                    },
                    {
                        label: "Projects",
                        path: ATLAS_ROUTES.PROJECTS,
                    },
                    {
                        label: project.projectName,
                    },
                ]}
            />

            {/* HEADER */}

            <AtlasProjectDetailsHeader
                project={project}
                isRefreshing={state.isRefreshing}
                isSyncing={state.isSyncing}
                isBusy={state.isBusy}
                syncDisabled={state.syncDisabled}
                onRefresh={state.handleRefresh}
                onSync={state.handleSync}
            />

            {/* PARENT RESOURCE ERRORS */}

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

            {state.organizationQuery.isError && (

                <AtlasErrorState
                    title="Parent organization unavailable"
                    error={state.organizationQuery.error}
                    isRetrying={state.organizationQuery.isFetching}
                    onRetry={() =>
                        void state.organizationQuery.refetch()
                    }
                />

            )}

            {/* TABS */}

            <Tabs
                value={activeTab}
                onValueChange={handleTabChange}
                className="space-y-6"
            >

                <div className="overflow-x-auto">

                    <TabsList className="h-auto min-w-max justify-start">

                        {PROJECT_TABS.map(tab => {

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
                                title="Project statistics unavailable"
                                error={state.summaryQuery.error}
                                isRetrying={state.summaryQuery.isFetching}
                                onRetry={() =>
                                    void state.summaryQuery.refetch()
                                }
                            />

                        </div>

                    )}

                    <AtlasProjectOverviewTab
                        project={project}
                        account={state.account}
                        organization={state.organization}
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

                {/* CLUSTERS */}

                <TabsContent value="clusters">

                    <AtlasProjectClustersTab
                        accountId={project.accountId}
                        organizationId={project.organizationId}
                        projectId={project.id}
                    />

                </TabsContent>

                {/* CONFIGURATION */}

                <TabsContent value="configuration">

                    <AtlasProjectConfigurationTab
                        project={project}
                        account={state.account}
                        organization={state.organization}
                    />

                </TabsContent>

                {/* DATABASE USERS */}

                <TabsContent value="database-users">

                    <AtlasPendingFeature
                        title="Database User Management"
                        description="Manage MongoDB database users and database-level permissions."
                        icon={Users}
                        features={[
                            "Create Database User",
                            "Update Database User",
                            "Delete Database User",
                            "Database Roles",
                            "Password Rotation",
                            "Authentication Methods",
                        ]}
                    />

                </TabsContent>

                {/* NETWORK ACCESS */}

                <TabsContent value="network-access">

                    <AtlasPendingFeature
                        title="Network Access Management"
                        description="Configure network connectivity and access restrictions for Atlas clusters."
                        icon={Network}
                        features={[
                            "IP Access List",
                            "CIDR Access",
                            "Temporary Access",
                            "Private Endpoints",
                            "Network Peering",
                        ]}
                    />

                </TabsContent>

                {/* ACCESS */}

                <TabsContent value="access">

                    <AtlasPendingFeature
                        title="Project Access Management"
                        description="Manage project users, teams and project-level administration permissions."
                        icon={ShieldCheck}
                        features={[
                            "Project Users",
                            "Project Teams",
                            "Project Roles",
                            "API Access",
                            "Service Accounts",
                        ]}
                    />

                </TabsContent>

                {/* ALERTS */}

                <TabsContent value="alerts">

                    <AtlasPendingFeature
                        title="Project Alerts"
                        description="Configure and monitor MongoDB Atlas alerts and notifications."
                        icon={Bell}
                        features={[
                            "Active Alerts",
                            "Alert History",
                            "Alert Configuration",
                            "Notification Channels",
                        ]}
                    />

                </TabsContent>

                {/* ACTIVITY */}

                <TabsContent value="activity">

                    <AtlasPendingFeature
                        title="Project Activity"
                        description="Inspect project events and resource management activity."
                        icon={Activity}
                        features={[
                            "Activity Feed",
                            "Project Events",
                            "Cluster Events",
                            "Configuration Changes",
                        ]}
                    />

                </TabsContent>

                {/* MANAGEMENT */}

                <TabsContent value="management">

                    <AtlasProjectManagementTab
                        project={project}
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

            <DeleteAtlasProjectDialog
                open={deleteOpen}
                project={project}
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

export default function AtlasProjectDetailsPage() {

    const { projectId } = useParams<{
        projectId: string;
    }>();

    if (!projectId?.trim()) {

        return (
            <AtlasErrorState
                title="Invalid Atlas Project"
                description="A project identifier is required."
            />
        );

    }

    return (
        <ProjectDetailsContent
            key={projectId}
            projectId={projectId}
        />
    );
}
