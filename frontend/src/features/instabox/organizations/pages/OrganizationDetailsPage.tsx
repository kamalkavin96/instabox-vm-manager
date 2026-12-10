import {
    lazy,
    Suspense,
} from "react";

import {
    Building2,
    ArrowLeft,
    AlertCircle,
    Loader2,
} from "lucide-react";

import {
    Link,
    useParams,
    useSearchParams,
} from "react-router-dom";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import OrganizationDetailsHeader from
    "../components/OrganizationDetailsHeader";

import OrganizationDetailsTabs from
    "../components/OrganizationDetailsTabs";

import {
    useGetOrganizationsQuery,
} from "../services/organizationApi";

import {
    ORGANIZATION_LIST_PATH,
    DEFAULT_ORGANIZATION_TAB,
    isOrganizationTab,
} from "../constants/organizationWorkspace.constants";

import type {
    OrganizationTabId,
} from "../types/organizationWorkspace.types";


// Lazy-loaded workspace tabs

const OrganizationOverviewTab = lazy(
    () => import("../tabs/OrganizationOverviewTab")
);

const OrganizationMachinesTab = lazy(
    () => import("../tabs/OrganizationMachinesTab")
);

const OrganizationSecretsTab = lazy(
    () => import("../tabs/OrganizationSecretsTab")
);

const OrganizationUsageTab = lazy(
    () => import("../tabs/OrganizationUsageTab")
);

const OrganizationActivityTab = lazy(
    () => import("../tabs/OrganizationActivityTab")
);

const OrganizationSettingsTab = lazy(
    () => import("../tabs/OrganizationSettingsTab")
);


// Tab component registry

const ORGANIZATION_TAB_COMPONENTS = {
    overview: OrganizationOverviewTab,
    machines: OrganizationMachinesTab,
    secrets: OrganizationSecretsTab,
    usage: OrganizationUsageTab,
    activity: OrganizationActivityTab,
    settings: OrganizationSettingsTab,
} satisfies Record<OrganizationTabId, unknown>;


// Page loading

function OrganizationPageLoading() {

    return (
        <div className="space-y-4">

            <Skeleton className="h-16 w-full" />

            <Skeleton className="h-12 w-full" />

            <div className="
                grid grid-cols-1 gap-3
                sm:grid-cols-3
            ">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
            </div>

            <Skeleton className="h-64 w-full" />

        </div>
    );
}


// Tab loading

function OrganizationTabLoading() {

    return (
        <div className="
            flex min-h-64 flex-col
            items-center justify-center gap-3
        ">
            <Loader2 className="
                size-7 animate-spin text-primary
            " />

            <span className="
                text-sm text-muted-foreground
            ">
                Loading workspace...
            </span>
        </div>
    );
}


// Main workspace

export default function OrganizationDetailsPage() {

    const { id } = useParams<{ id: string }>();

    const [searchParams, setSearchParams] =
        useSearchParams();

    const requestedTab = searchParams.get("tab");

    const activeTab: OrganizationTabId =
        isOrganizationTab(requestedTab)
            ? requestedTab
            : DEFAULT_ORGANIZATION_TAB;


    // Organization query

    const {
        data: organizations = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetOrganizationsQuery(undefined, {
        refetchOnMountOrArgChange: true,
        refetchOnFocus: true,
        refetchOnReconnect: true,
    });


    // Resolve current organization

    const organization = organizations.find(
        (item) => String(item.id) === id
    );


    // Change tab

    const handleTabChange = (
        tab: OrganizationTabId
    ) => {

        setSearchParams((previous) => {

            const next = new URLSearchParams(previous);

            if (tab === DEFAULT_ORGANIZATION_TAB) {

                next.delete("tab");

            } else {

                next.set("tab", tab);
            }

            return next;
        });
    };


    // Loading state

    if (isLoading || (isFetching && !organization)) {

        return <OrganizationPageLoading />;
    }


    // Error state

    if (isError && !organization) {

        return (
            <>
                <AppPageHeader
                    title="Organization"
                    icon={<Building2 className="size-6" />}
                />

                <div className="
                    flex min-h-64 flex-col
                    items-center justify-center gap-4
                    rounded-md border border-border
                ">
                    <AlertCircle className="
                        size-8 text-destructive
                    " />

                    <h2 className="font-semibold">
                        Failed to load organization
                    </h2>

                    <Button
                        variant="outline"
                        disabled={isFetching}
                        onClick={() => void refetch()}
                    >
                        Retry
                    </Button>
                </div>
            </>
        );
    }


    // Not found state

    if (!organization) {

        return (
            <>
                <AppPageHeader
                    title="Organization Not Found"
                    icon={<Building2 className="size-6" />}
                />

                <div className="
                    flex min-h-64 flex-col
                    items-center justify-center gap-4
                    rounded-md border border-border
                ">
                    <Building2 className="
                        size-10 text-muted-foreground
                    " />

                    <p className="
                        text-sm text-muted-foreground
                    ">
                        The requested organization does not exist.
                    </p>

                    <Button
                        variant="outline"
                        asChild
                    >
                        <Link to={ORGANIZATION_LIST_PATH}>

                            <ArrowLeft className="size-4" />

                            Back to Organizations

                        </Link>
                    </Button>
                </div>
            </>
        );
    }


    // Resolve selected tab

    const ActiveTabComponent =
        ORGANIZATION_TAB_COMPONENTS[activeTab];


    return (
        <div className="
            flex min-h-0 min-w-0
            flex-col
        ">

            {/* Workspace Header */}

            <OrganizationDetailsHeader
                organization={organization}
                fetching={isFetching}
                onRefresh={() => void refetch()}
            />


            {/* Workspace Navigation */}

            <OrganizationDetailsTabs
                activeTab={activeTab}
                onTabChange={handleTabChange}
            />


            {/* Refresh Error */}

            {isError && (
                <div className="
                    mt-3 flex items-center gap-2
                    rounded-md border border-destructive/30
                    bg-destructive/5 p-3
                    text-xs text-destructive
                ">
                    <AlertCircle className="size-4 shrink-0" />

                    Failed to refresh organization information.
                </div>
            )}


            {/* Workspace Content */}

            <div className="min-w-0 flex-1 py-4">

                <Suspense
                    fallback={<OrganizationTabLoading />}
                >
                    <ActiveTabComponent
                        key={`${organization.id}:${activeTab}`}
                        organization={organization}
                    />
                </Suspense>

            </div>

        </div>
    );
}