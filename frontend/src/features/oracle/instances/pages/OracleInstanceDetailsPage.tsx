import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    ArrowLeft,
    Server,
    RefreshCw,
    Pencil,
    Trash2,
    Cpu,
    MemoryStick,
    Globe2,
    Terminal,
    Folder,
    Copy,
} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardHeader,
    CardTitle,
    CardContent,
} from "@/components/ui/card";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import {
    useGetOracleInstanceQuery,
    useGetOracleInstanceDetailsQuery,
    useSyncOracleInstanceMutation,
} from "../api/oracleInstanceApi";

import {
    formatDate,
    copyToClipboard,
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

import InstanceStatusBadge from "../components/InstanceStatusBadge";
import InstanceActions from "../components/InstanceActions";
import EditInstanceModal from "../components/EditInstanceModal";
import TerminateInstanceModal from "../components/TerminateInstanceModal";

export default function OracleInstanceDetailsPage() {

    const {
        tenancyId = "",
        instanceId = "",
    } = useParams<{
        tenancyId: string;
        instanceId: string;
    }>();

    const navigate = useNavigate();

    const [tab, setTab] = useState("overview");

    const [editOpen, setEditOpen] = useState(false);

    const [terminateOpen, setTerminateOpen] = useState(false);

    const args = { tenancyId, instanceId };

    const validParams = Boolean(tenancyId && instanceId);

    const {
        currentData: instance,
        isLoading,
        error,
        refetch,
    } = useGetOracleInstanceQuery(args, {
        skip: !validParams,
    });

    const detailsQuery =
        useGetOracleInstanceDetailsQuery(args, {
            skip: !validParams || tab !== "raw",
        });

    const [sync, { isLoading: syncing }] =
        useSyncOracleInstanceMutation();

    async function handleSync() {

        try {

            await sync(args).unwrap();

            toast.success("Instance synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Synchronization failed"),
            );
        }
    }

    if (isLoading) {

        return (
            <div className="space-y-4">

                <Skeleton className="h-16 w-full" />

                <Skeleton className="h-48 w-full" />

                <Skeleton className="h-64 w-full" />

            </div>
        );
    }

    if (!instance || error) {

        return (
            <div className="space-y-4">

                <Button
                    variant="outline"
                    onClick={() => navigate("/oracle/instances")}
                >
                    <ArrowLeft className="size-4" />
                    Back
                </Button>

                <p className="rounded-lg border p-8 text-destructive">
                    {getErrorMessage(error, "Instance not found")}
                </p>

                {validParams && (

                    <Button onClick={() => void refetch()}>
                        Retry
                    </Button>

                )}

            </div>
        );
    }

    const mutable = [
        "RUNNING",
        "STOPPED",
    ].includes(instance.lifecycleState);

    return (
        <div className="space-y-6">

            <AppPageHeader
                title={instance.displayName}
                subtitle={`${instance.shape} · ${instance.region}`}
                actions={
                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate(
                                    `/oracle/instances?tenancyId=${encodeURIComponent(tenancyId)}`,
                                )
                            }
                        >
                            <ArrowLeft className="size-4" />
                            Back
                        </Button>

                        <Button
                            variant="outline"
                            disabled={syncing}
                            onClick={() => void handleSync()}
                        >
                            <RefreshCw
                                className={`size-4 ${
                                    syncing ? "animate-spin" : ""
                                }`}
                            />
                            Sync
                        </Button>

                        <Button
                            variant="outline"
                            disabled={!mutable}
                            onClick={() => setEditOpen(true)}
                        >
                            <Pencil className="size-4" />
                            Edit
                        </Button>

                        <Button
                            variant="outline"
                            className="text-destructive"
                            disabled={!mutable}
                            onClick={() => setTerminateOpen(true)}
                        >
                            <Trash2 className="size-4" />
                            Terminate
                        </Button>

                    </div>
                }
            />

            <Card>

                <CardContent className="space-y-5 p-6">

                    <div className="flex flex-wrap items-start gap-5">

                        <div className="rounded-2xl bg-red-500/10 p-5">

                            <Server className="size-10 text-red-600" />

                        </div>

                        <div className="min-w-0 flex-1">

                            <div className="flex flex-wrap items-center gap-3">

                                <h2 className="text-2xl font-semibold">
                                    {instance.displayName}
                                </h2>

                                <InstanceStatusBadge
                                    status={instance.lifecycleState}
                                />

                            </div>

                            <p className="mt-2 text-muted-foreground">
                                {instance.shape}
                            </p>

                            <div className="mt-4 flex flex-wrap gap-5 text-sm">

                                <span className="flex items-center gap-2">
                                    <Cpu className="size-4" />
                                    {instance.ocpus ?? "—"} OCPUs
                                </span>

                                <span className="flex items-center gap-2">
                                    <MemoryStick className="size-4" />
                                    {instance.memoryInGBs ?? "—"} GB RAM
                                </span>

                                <span className="flex items-center gap-2">
                                    <Globe2 className="size-4" />
                                    {instance.region}
                                </span>

                            </div>

                        </div>

                    </div>

                    <div className="border-t pt-4">

                        <InstanceActions instance={instance} />

                    </div>

                </CardContent>

            </Card>

            <Tabs
                value={tab}
                onValueChange={setTab}
                className="space-y-5"
            >

                <div className="overflow-x-auto">

                    <TabsList>

                        <TabsTrigger value="overview">
                            Overview
                        </TabsTrigger>

                        <TabsTrigger value="hardware">
                            Hardware
                        </TabsTrigger>

                        <TabsTrigger value="network">
                            Networking
                        </TabsTrigger>

                        <TabsTrigger value="access">
                            Access
                        </TabsTrigger>

                        <TabsTrigger value="tags">
                            Tags
                        </TabsTrigger>

                        <TabsTrigger value="raw">
                            Raw JSON
                        </TabsTrigger>

                    </TabsList>

                </div>

                <TabsContent value="overview">

                    <div className="grid gap-4 xl:grid-cols-2">

                        <InfoCard title="Instance Information">

                            <Detail label="Name" value={instance.displayName} />

                            <Detail label="Instance OCID" value={instance.instanceId} />

                            <Detail label="Lifecycle State" value={instance.lifecycleState} />

                            <Detail
                                label="Created At"
                                value={formatDate(instance.instanceCreatedAt)}
                            />

                            <Detail
                                label="Last Synchronized"
                                value={formatDate(instance.syncedAt)}
                            />

                        </InfoCard>

                        <InfoCard title="Placement">

                            <Detail label="Region" value={instance.region} />

                            <Detail
                                label="Availability Domain"
                                value={instance.availabilityDomain}
                            />

                            <Detail
                                label="Fault Domain"
                                value={instance.faultDomain}
                            />

                            <Detail
                                label="Compartment OCID"
                                value={instance.compartmentId}
                            />

                            <Button
                                variant="outline"
                                onClick={() =>
                                    navigate(
                                        `/oracle/compartments/${encodeURIComponent(tenancyId)}/${encodeURIComponent(instance.compartmentId)}`,
                                    )
                                }
                            >
                                <Folder className="size-4" />
                                Open Compartment
                            </Button>

                        </InfoCard>

                    </div>

                </TabsContent>

                <TabsContent value="hardware">

                    <InfoCard title="Compute Hardware">

                        <Detail label="Shape" value={instance.shape} />

                        <Detail
                            label="Processor"
                            value={instance.processorDescription}
                        />

                        <Detail
                            label="OCPUs"
                            value={String(instance.ocpus ?? "—")}
                        />

                        <Detail
                            label="Memory"
                            value={`${instance.memoryInGBs ?? "—"} GB`}
                        />

                        <Detail label="Image OCID" value={instance.imageId} />

                        <Button
                            disabled={!mutable}
                            onClick={() => setEditOpen(true)}
                        >
                            Resize Instance
                        </Button>

                    </InfoCard>

                </TabsContent>

                <TabsContent value="network">

                    <InfoCard title="Network Interfaces">

                        {!instance.networkDetailsAvailable && (

                            <p className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-600">
                                Network details may be stale or unavailable.
                                Synchronize to refresh.
                            </p>

                        )}

                        <Detail label="Public IP" value={instance.publicIp} />

                        <Detail label="Private IP" value={instance.privateIp} />

                        <Detail label="Subnet OCID" value={instance.subnetId} />

                        <Detail label="Primary VNIC OCID" value={instance.vnicId} />

                        <pre className="overflow-auto rounded-lg bg-muted p-4 text-xs">
                            {JSON.stringify(instance.vnics ?? [], null, 2)}
                        </pre>

                    </InfoCard>

                </TabsContent>

                <TabsContent value="access">

                    <InfoCard title="SSH Access">

                        <Terminal className="size-8 text-muted-foreground" />

                        <p className="text-sm text-muted-foreground">
                            Use the private key corresponding to the SSH
                            public key supplied during instance creation.
                            Network connectivity and SSH rules must permit access.
                        </p>

                        {instance.publicIp && (

                            <>

                                <Detail
                                    label="Ubuntu Image Example"
                                    value={`ssh ubuntu@${instance.publicIp}`}
                                />

                                <Detail
                                    label="Oracle Linux Image Example"
                                    value={`ssh opc@${instance.publicIp}`}
                                />

                            </>

                        )}

                        <Button disabled variant="outline">
                            Browser Terminal — Coming Soon
                        </Button>

                    </InfoCard>

                </TabsContent>

                <TabsContent value="tags">

                    <InfoCard title="Instance Tags">

                        <p className="text-sm font-medium">
                            Free-form Tags
                        </p>

                        <pre className="overflow-auto rounded-lg bg-muted p-4 text-xs">
                            {JSON.stringify(instance.freeformTags ?? {}, null, 2)}
                        </pre>

                        <p className="text-sm font-medium">
                            Defined Tags
                        </p>

                        <pre className="overflow-auto rounded-lg bg-muted p-4 text-xs">
                            {JSON.stringify(instance.definedTags ?? {}, null, 2)}
                        </pre>

                    </InfoCard>

                </TabsContent>

                <TabsContent value="raw">

                    <InfoCard title="Stored Instance Metadata">

                        {detailsQuery.isFetching ? (

                            <Skeleton className="h-48 w-full" />

                        ) : detailsQuery.isError ? (

                            <p className="text-destructive">
                                Unable to load instance metadata.
                            </p>

                        ) : (

                            <pre className="max-h-[600px] overflow-auto rounded-lg bg-muted p-4 text-xs">
                                {JSON.stringify(
                                    detailsQuery.currentData ?? {},
                                    null,
                                    2,
                                )}
                            </pre>

                        )}

                    </InfoCard>

                </TabsContent>

            </Tabs>

            <EditInstanceModal
                instance={instance}
                open={editOpen}
                onOpenChange={setEditOpen}
            />

            <TerminateInstanceModal
                instance={instance}
                open={terminateOpen}
                onOpenChange={setTerminateOpen}
            />

        </div>
    );
}

function InfoCard({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {

    return (
        <Card>

            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>

            <CardContent className="space-y-5">
                {children}
            </CardContent>

        </Card>
    );
}

function Detail({
    label,
    value,
}: {
    label: string;
    value?: string | null;
}) {

    return (
        <div className="space-y-1">

            <p className="text-sm text-muted-foreground">
                {label}
            </p>

            <div className="flex items-center gap-2">

                <p className="min-w-0 flex-1 break-all text-sm font-medium">
                    {value || "—"}
                </p>

                {value && (

                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        onClick={() =>
                            void copyToClipboard(value, label)
                        }
                    >
                        <Copy className="size-3" />
                    </Button>

                )}

            </div>

        </div>
    );
}