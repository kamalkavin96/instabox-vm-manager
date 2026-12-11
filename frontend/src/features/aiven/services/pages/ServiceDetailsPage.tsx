import { useState } from "react";
import {
    Server,
    ArrowLeft,
    RefreshCw,
    Trash2,
    LayoutDashboard,
    Network,
    Cpu,
    Settings2,
    CircleAlert,
} from "lucide-react";

import { Link, useNavigate, useParams } from "react-router-dom";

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
    aivenPaths,
} from "../../constants/aiven.paths";

import { useGetAivenServiceQuery } from "../services/aivenServiceApi";

import {
    ServiceOverview,
    ServiceConnection,
    ServiceResources,
    ServiceConfiguration,
} from "../components/ServiceInformation";

import {
    ServiceTypeBadge,
    getServiceTypeConfig,
} from "../components/ServiceTypeBadge";

import { ServiceStatusBadge } from "../components/ServiceStatusBadge";
import { DeleteServiceDialog } from "../components/DeleteServiceDialog";
import { getServiceErrorMessage } from "../utils/service.utils";

import type {
    AivenServiceDetailsTab,
} from "../types/aivenService.types";

const SERVICE_TABS = [
    {
        value: "overview",
        label: "Overview",
        icon: LayoutDashboard,
    },
    {
        value: "connection",
        label: "Connection",
        icon: Network,
    },
    {
        value: "resources",
        label: "Resources",
        icon: Cpu,
    },
    {
        value: "configuration",
        label: "Configuration",
        icon: Settings2,
    },
] as const;

export default function ServiceDetailsPage() {

    const navigate = useNavigate();

    const { projectId, serviceName } = useParams<{
        projectId: string;
        serviceName: string;
    }>();

    const [activeTab, setActiveTab] =
        useState<AivenServiceDetailsTab>("overview");

    const [deleteDialogOpen, setDeleteDialogOpen] =
        useState(false);

    const {
        currentData: service,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenServiceQuery(
        {
            projectId: projectId ?? "",
            serviceName: serviceName ?? "",
        },
        {
            skip: !projectId || !serviceName,
        },
    );

    const busy = deleteDialogOpen;

    const HeaderIcon = service
        ? getServiceTypeConfig(service.serviceType).icon
        : Server;

    function handleDeleted() {
        setDeleteDialogOpen(false);
        navigate(AIVEN_PATHS.SERVICES, {
            replace: true,
        });
    }

    return (
        <div className="space-y-4">

            {/* PAGE HEADER */}

            <AppPageHeader
                title={
                    service?.serviceName
                    || serviceName
                    || "Service Details"
                }
                breadcrumb="Aiven / Services / Details"
                icon={<HeaderIcon className="size-5" />}
                metadata={
                    service ? (
                        <div className="flex flex-wrap items-center gap-2">

                            <ServiceTypeBadge
                                serviceType={service.serviceType}
                            />

                            <ServiceStatusBadge
                                state={service.state}
                            />

                            <Link
                                to={aivenPaths.projectDetails(
                                    service.projectId,
                                )}
                                className="
                                    text-xs text-muted-foreground
                                    hover:text-primary hover:underline
                                "
                            >
                                {service.projectId}
                            </Link>

                            {isFetching && !isLoading && (
                                <RefreshCw className="
                                    size-3 animate-spin
                                    text-muted-foreground
                                " />
                            )}

                        </div>
                    ) : undefined
                }
                actions={
                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                                navigate(AIVEN_PATHS.SERVICES)
                            }
                        >
                            <ArrowLeft className="size-4" />
                            Back
                        </Button>

                        {service && (
                            <>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="size-8"
                                    title="Refresh service"
                                    aria-label="Refresh service"
                                    disabled={busy || isFetching}
                                    onClick={() => refetch()}
                                >
                                    <RefreshCw
                                        className={`size-3.5 ${
                                            isFetching
                                                ? "animate-spin"
                                                : ""
                                        }`}
                                    />
                                </Button>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="
                                        text-destructive
                                        hover:bg-destructive/10
                                        hover:text-destructive
                                    "
                                    disabled={busy || isError || isFetching}
                                    onClick={() =>
                                        setDeleteDialogOpen(true)
                                    }
                                >
                                    <Trash2 className="size-3.5" />
                                    Delete
                                </Button>
                            </>
                        )}

                    </div>
                }
            />

            {/* PAGE CONTENT */}

            {!projectId || !serviceName ? (

                <div className="rounded-lg border bg-card p-6">
                    <p className="text-sm text-destructive">
                        Project ID and service name are required.
                    </p>
                </div>

            ) : isLoading || (!service && isFetching) ? (

                <div className="space-y-4">

                    <div className="
                        h-10 animate-pulse rounded-md bg-muted
                    " />

                    <div className="
                        grid grid-cols-1 gap-4 lg:grid-cols-2
                    ">
                        <div className="
                            h-96 animate-pulse rounded-lg
                            border bg-muted/50
                        " />

                        <div className="
                            h-96 animate-pulse rounded-lg
                            border bg-muted/50
                        " />
                    </div>

                </div>

            ) : isError ? (

                <div className="
                    flex min-h-48 flex-col items-center
                    justify-center gap-3 rounded-lg
                    border bg-card p-6
                ">

                    <CircleAlert className="size-6 text-destructive" />

                    <p className="text-sm font-semibold">
                        Unable to load service
                    </p>

                    <p className="text-xs text-muted-foreground">
                        {getServiceErrorMessage(error)}
                    </p>

                    <Button
                        variant="outline"
                        size="sm"
                        disabled={isFetching}
                        onClick={() => refetch()}
                    >
                        <RefreshCw className="size-3.5" />
                        Retry
                    </Button>

                </div>

            ) : service ? (

                <Tabs
                    value={activeTab}
                    onValueChange={(value) =>
                        setActiveTab(value as AivenServiceDetailsTab)
                    }
                    className="space-y-4"
                >

                    {/* TAB NAVIGATION */}

                    <div className="overflow-x-auto border-b">

                        <TabsList className="
                            h-auto w-max min-w-full
                            justify-start gap-4
                            rounded-none bg-transparent p-0
                        ">

                            {SERVICE_TABS.map((tab) => {

                                const Icon = tab.icon;

                                return (
                                    <TabsTrigger
                                        key={tab.value}
                                        value={tab.value}
                                        className="
                                            flex-none gap-2
                                            rounded-none border-0
                                            border-b-2 border-transparent
                                            bg-transparent px-3 py-2.5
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

                    {/* TAB CONTENT */}

                    <TabsContent value="overview" className="mt-0">
                        <ServiceOverview service={service} />
                    </TabsContent>

                    <TabsContent value="connection" className="mt-0">
                        <ServiceConnection service={service} />
                    </TabsContent>

                    <TabsContent value="resources" className="mt-0">
                        <ServiceResources service={service} />
                    </TabsContent>

                    <TabsContent value="configuration" className="mt-0">
                        <ServiceConfiguration service={service} />
                    </TabsContent>

                </Tabs>

            ) : (

                <div className="rounded-lg border bg-card p-6">
                    <p className="text-sm text-muted-foreground">
                        Service not found.
                    </p>
                </div>

            )}

            {/* DELETE DIALOG */}

            {service && deleteDialogOpen && (
                <DeleteServiceDialog
                    key={service.id}
                    open={true}
                    service={service}
                    onClose={() => setDeleteDialogOpen(false)}
                    onDeleted={handleDeleted}
                />
            )}

        </div>
    );
}