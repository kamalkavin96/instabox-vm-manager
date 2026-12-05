import {
    Building2,
    Server,
    CalendarDays,
    Clock3,
    ArrowLeft,
    ArrowRight,
    RefreshCw,
    AlertCircle,
} from "lucide-react";

import {
    Link,
    useParams,
    useNavigate,
} from "react-router-dom";

import AppPageHeader from "@/components/common/AppPageHeader";

import AppCopyButton from "@/components/common/AppCopyButton";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { cn } from "@/lib/utils";

import OrganizationRenameForm from
    "../components/OrganizationRenameForm";

import OrganizationSyncForm from
    "../components/OrganizationSyncForm";

import OrganizationDeleteForm from
    "../components/OrganizationDeleteForm";

import {
    useGetOrganizationsQuery,
} from "../services/organizationApi";

import {
    getOrganizationAccent,
    formatOrganizationDate,
} from "../utils/organization.utils";

export default function OrganizationDetailsPage() {

    const { id } = useParams<{ id: string }>();

    const navigate = useNavigate();

    const {
        data: organizations = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetOrganizationsQuery(undefined, {

        refetchOnFocus: true,

        refetchOnReconnect: true,

    });

    const organization = organizations.find(
        (item) => String(item.id) === id
    );

    // Loading State

    if (isLoading) {

        return (

            <div className="space-y-5">

                <Skeleton className="h-16 w-full" />

                <Skeleton className="h-32 w-full" />

                <Skeleton className="h-40 w-full" />

                <Skeleton className="h-40 w-full" />

            </div>

        );

    }

    // Error State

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

                    <AlertCircle className="size-8 text-destructive" />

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

    // Not Found State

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

                    <p className="text-sm text-muted-foreground">

                        The requested organization does not exist.

                    </p>

                    <Button
                        variant="outline"
                        onClick={() =>
                            navigate("/instabox/organizations")
                        }
                    >

                        <ArrowLeft className="size-4" />

                        Back to Organizations

                    </Button>

                </div>

            </>

        );

    }

    const overviewItems = [

        {
            label: "Virtual Machines",
            value: organization.machineCount ?? 0,
            icon: Server,
        },

        {
            label: "Created",
            value: formatOrganizationDate(
                organization.createdAt
            ),
            icon: CalendarDays,
        },

        {
            label: "Last Updated",
            value: formatOrganizationDate(
                organization.updatedAt
            ),
            icon: Clock3,
        },

    ];

    return (

        <>

            <AppPageHeader

                title={organization.organizationName}

                breadcrumb={

                    <div className="flex items-center gap-2">

                        <Link
                            to="/instabox/organizations"
                            className="hover:underline"
                        >

                            Organizations

                        </Link>

                        <span>/</span>

                        <span className="text-foreground">

                            {organization.organizationName}

                        </span>

                    </div>

                }

                icon={

                    <div
                        className={cn(
                            "flex size-10 items-center",
                            "justify-center rounded-md border",
                            getOrganizationAccent(organization.id)
                        )}
                    >

                        <Building2 className="size-5" />

                    </div>

                }

                metadata={

                    <div className="flex items-center gap-1">

                        <span className="
                            select-text font-mono
                            text-xs text-muted-foreground
                        ">

                            {organization.organizationId}

                        </span>

                        <AppCopyButton
                            value={organization.organizationId}
                            label="Organization ID"
                        />

                    </div>

                }

                actions={

                    <>

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate("/instabox/organizations")
                            }
                        >

                            <ArrowLeft className="size-4" />

                            Back

                        </Button>

                        <Button
                            variant="outline"
                            disabled={isFetching}
                            onClick={() => void refetch()}
                        >

                            <RefreshCw
                                className={cn(
                                    "size-4",
                                    isFetching && "animate-spin"
                                )}
                            />

                            Refresh

                        </Button>

                    </>

                }

            />

            <div className="space-y-5">

                {/* Organization Overview */}

                <section className="
                    rounded-md border border-border
                    bg-card
                ">

                    <div className="border-b border-border p-5">

                        <h2 className="text-base font-semibold">

                            Organization Overview

                        </h2>

                        <p className="mt-1 text-xs text-muted-foreground">

                            Workspace information and resource summary.

                        </p>

                    </div>

                    <div className="
                        grid grid-cols-1
                        divide-y divide-border
                        sm:grid-cols-3
                        sm:divide-x sm:divide-y-0
                    ">

                        {overviewItems.map((item) => {

                            const Icon = item.icon;

                            return (

                                <div
                                    key={item.label}
                                    className="space-y-2 p-5"
                                >

                                    <div className="
                                        flex items-center gap-2
                                        text-xs text-muted-foreground
                                    ">

                                        <Icon className="size-4" />

                                        {item.label}

                                    </div>

                                    <div className="
                                        text-lg font-semibold
                                        text-foreground
                                    ">

                                        {item.value}

                                    </div>

                                </div>

                            );

                        })}

                    </div>

                </section>

                {/* Organization Machines */}

                <section className="
                    flex flex-wrap items-center
                    justify-between gap-4
                    rounded-md border border-border
                    bg-card p-5
                ">

                    <div className="flex items-center gap-3">

                        <div className="
                            flex size-10 items-center
                            justify-center rounded-md
                            bg-primary/10 text-primary
                        ">

                            <Server className="size-5" />

                        </div>

                        <div>

                            <h2 className="font-semibold">

                                Organization Machines

                            </h2>

                            <p className="
                                mt-1 text-xs text-muted-foreground
                            ">

                                {organization.machineCount ?? 0}
                                {" "}synced virtual machines

                            </p>

                        </div>

                    </div>

                    <Button
                        variant="outline"
                        onClick={() =>

                            navigate(
                                `/instabox/machines?organizationId=${encodeURIComponent(
                                    organization.organizationId
                                )}`
                            )

                        }
                    >

                        View Machines

                        <ArrowRight className="size-4" />

                    </Button>

                </section>

                {/* Rename Organization */}

                <OrganizationRenameForm
                    key={`${organization.organizationId}:${organization.organizationName}`}
                    organization={organization}
                />

                {/* Synchronize Machines */}

                <OrganizationSyncForm
                    key={organization.id}
                    organizationId={organization.id}
                />

                {/* Delete Organization */}

                <OrganizationDeleteForm
                    key={`${organization.id}:${organization.organizationName}`}
                    organization={organization}
                />

            </div>

        </>

    );

}