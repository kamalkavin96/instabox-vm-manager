import { useState } from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    ArrowLeft,
    Database,
    RefreshCw,
    Play,
    Square,
    RotateCw,
    Trash2,
    Copy,
} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {

    useGetOracleHeatWaveQuery,

    useSyncOracleHeatWaveMutation,

    useExecuteOracleHeatWaveActionMutation,

    useDeleteOracleHeatWaveMutation,

    useGetOracleHeatWaveClusterQuery,

    useGetOracleHeatWaveDetailsQuery,

} from "../api/oracleHeatWaveApi";

import type {
    HeatWaveAction,
} from "../types/heatwave.types";

import HeatWaveStatusBadge from "../components/HeatWaveStatusBadge";

import {
    formatDate,
    copyToClipboard,
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

export default function OracleHeatWaveDetailsPage() {

    const navigate = useNavigate();

    const {
        tenancyId = "",
        dbSystemId = "",
    } = useParams<{
        tenancyId: string;
        dbSystemId: string;
    }>();

    const args = {
        tenancyId,
        dbSystemId,
    };

    const [activeTab, setActiveTab] =
        useState("overview");

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const [deleteConfirmation, setDeleteConfirmation] =
        useState("");

    const [pendingAction, setPendingAction] =
        useState<HeatWaveAction | null>(null);

    const {

        currentData: db,

        isLoading,

        isFetching,

        isError,

        refetch,

    } = useGetOracleHeatWaveQuery(args, {

        skip: !tenancyId || !dbSystemId,

    });

    const clusterQuery =
        useGetOracleHeatWaveClusterQuery(args, {

            skip:
                !db ||
                !db.heatWaveClusterAttached ||
                activeTab !== "cluster",

        });

    const detailsQuery =
        useGetOracleHeatWaveDetailsQuery(args, {

            skip: !db || activeTab !== "raw",

        });

    const [sync, syncState] =
        useSyncOracleHeatWaveMutation();

    const [executeAction, actionState] =
        useExecuteOracleHeatWaveActionMutation();

    const [deleteDb, deleteState] =
        useDeleteOracleHeatWaveMutation();

    const busy =
        syncState.isLoading ||
        actionState.isLoading ||
        deleteState.isLoading;

    async function handleSync() {

        try {

            await sync(args).unwrap();

            toast.success("Database synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Synchronization failed"),
            );
        }
    }

    async function handleAction() {

        if (!pendingAction) return;

        try {

            const result = await executeAction({

                ...args,

                action: pendingAction,

            }).unwrap();

            toast.success(
                `${result.operation} request accepted`,
            );

            setPendingAction(null);

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Operation failed"),
            );
        }
    }

    async function handleDelete() {

        if (
            !db ||
            deleteConfirmation !== db.displayName
        ) {
            return;
        }

        try {

            await deleteDb(args).unwrap();

            toast.success("Database deletion request accepted");

            setDeleteOpen(false);

            navigate("/oracle/heatwave");

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Deletion failed"),
            );
        }
    }

    if (isLoading || (isFetching && !db)) {

        return (

            <div className="space-y-4">

                <Skeleton className="h-16" />

                <Skeleton className="h-48" />

                <Skeleton className="h-72" />

            </div>
        );
    }

    if (isError || !db) {

        return (

            <div className="space-y-4">

                <Button
                    variant="outline"
                    onClick={() => navigate("/oracle/heatwave")}
                >

                    <ArrowLeft className="size-4" />

                    Back

                </Button>

                <div className="rounded-lg border p-10 text-center">

                    Database not found or unavailable.

                    <Button

                        className="ml-3"

                        variant="outline"

                        onClick={() => void refetch()}

                    >

                        Retry

                    </Button>

                </div>

            </div>
        );
    }

    const isActive =
        db.lifecycleState === "ACTIVE";

    const isInactive =
        db.lifecycleState === "INACTIVE";

    return (

        <div className="space-y-6">

            <AppPageHeader

                title={db.displayName}

                subtitle="Oracle MySQL HeatWave DB System"

                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button

                            variant="outline"

                            onClick={() =>
                                navigate("/oracle/heatwave")
                            }

                        >

                            <ArrowLeft className="size-4" />

                            Back

                        </Button>

                        <Button

                            variant="outline"

                            disabled={busy}

                            onClick={() => void handleSync()}

                        >

                            <RefreshCw

                                className={`size-4 ${
                                    syncState.isLoading
                                        ? "animate-spin"
                                        : ""
                                }`}

                            />

                            Sync

                        </Button>

                        <Button

                            variant="outline"

                            disabled={busy || !isInactive}

                            onClick={() =>
                                setPendingAction("START")
                            }

                        >

                            <Play className="size-4" />

                            Start

                        </Button>

                        <Button

                            variant="outline"

                            disabled={busy || !isActive}

                            onClick={() =>
                                setPendingAction("STOP")
                            }

                        >

                            <Square className="size-4" />

                            Stop

                        </Button>

                        <Button

                            variant="outline"

                            disabled={busy || !isActive}

                            onClick={() =>
                                setPendingAction("RESTART")
                            }

                        >

                            <RotateCw className="size-4" />

                            Restart

                        </Button>

                        <Button

                            variant="destructive"

                            disabled={
                                busy ||
                                ["DELETING", "DELETED"].includes(
                                    db.lifecycleState,
                                )
                            }

                            onClick={() => {

                                setDeleteConfirmation("");

                                setDeleteOpen(true);
                            }}

                        >

                            <Trash2 className="size-4" />

                            Delete

                        </Button>

                    </div>
                }

            />

            <Card>

                <CardContent className="flex flex-wrap items-center gap-5 p-6">

                    <div className="rounded-2xl bg-blue-500/10 p-5">

                        <Database className="size-10 text-blue-600" />

                    </div>

                    <div className="flex-1 space-y-2">

                        <div className="flex flex-wrap items-center gap-3">

                            <h2 className="text-2xl font-semibold">

                                {db.displayName}

                            </h2>

                            <HeatWaveStatusBadge
                                status={db.lifecycleState}
                            />

                        </div>

                        <p className="text-sm text-muted-foreground">

                            {db.description || "No description"}

                        </p>

                        <div className="flex flex-wrap gap-2">

                            <Badge variant="secondary">

                                MySQL {db.mysqlVersion}

                            </Badge>

                            <Badge variant="outline">

                                {db.shapeName}

                            </Badge>

                            <Badge variant="outline">

                                {db.region}

                            </Badge>

                            {db.highlyAvailable && (

                                <Badge variant="outline">

                                    High Availability

                                </Badge>

                            )}

                            {db.heatWaveClusterAttached && (

                                <Badge>

                                    HeatWave Enabled

                                </Badge>

                            )}

                        </div>

                    </div>

                </CardContent>

            </Card>

            <Tabs

                value={activeTab}

                onValueChange={setActiveTab}

            >

                <TabsList>

                    <TabsTrigger value="overview">
                        Overview
                    </TabsTrigger>

                    <TabsTrigger value="network">
                        Networking
                    </TabsTrigger>

                    <TabsTrigger value="cluster">
                        HeatWave Cluster
                    </TabsTrigger>

                    <TabsTrigger value="tags">
                        Tags
                    </TabsTrigger>

                    <TabsTrigger value="raw">
                        Raw JSON
                    </TabsTrigger>

                </TabsList>

                <TabsContent
                    value="overview"
                    className="mt-5"
                >

                    <div className="grid gap-5 xl:grid-cols-2">

                        <InfoCard title="Database Information">

                            <Field label="Name" value={db.displayName} />

                            <Field label="DB System OCID" value={db.dbSystemId} copyable />

                            <Field label="Tenancy OCID" value={db.tenancyId} copyable />

                            <Field label="Compartment OCID" value={db.compartmentId} copyable />

                            <Field label="MySQL Version" value={db.mysqlVersion} />

                            <Field label="Lifecycle Details" value={db.lifecycleDetails} />

                        </InfoCard>

                        <InfoCard title="Hardware Configuration">

                            <Field label="Shape" value={db.shapeName} />

                            <Field

                                label="Storage"

                                value={
                                    db.dataStorageSizeInGBs == null
                                        ? "—"
                                        : `${db.dataStorageSizeInGBs} GB`
                                }

                            />

                            <Field label="Region" value={db.region} />

                            <Field label="Availability Domain" value={db.availabilityDomain} />

                            <Field label="Fault Domain" value={db.faultDomain} />

                            <Field label="Configuration OCID" value={db.configurationId} copyable />

                        </InfoCard>

                        <InfoCard title="Database Features">

                            <Field

                                label="High Availability"

                                value={
                                    db.highlyAvailable == null
                                        ? "Unknown"
                                        : db.highlyAvailable
                                            ? "Enabled"
                                            : "Disabled"
                                }

                            />

                            <Field

                                label="Automatic Backup"

                                value={
                                    db.backupEnabled == null
                                        ? "Unknown"
                                        : db.backupEnabled
                                            ? "Enabled"
                                            : "Disabled"
                                }

                            />

                            <Field

                                label="HeatWave Cluster"

                                value={
                                    db.heatWaveClusterAttached
                                        ? "Attached"
                                        : "Not attached"
                                }

                            />

                        </InfoCard>

                        <InfoCard title="Activity">

                            <Field label="Created" value={formatDate(db.dbCreatedAt)} />

                            <Field label="Updated" value={formatDate(db.dbUpdatedAt)} />

                            <Field label="Last Synced" value={formatDate(db.syncedAt)} />

                        </InfoCard>

                    </div>

                </TabsContent>

                <TabsContent
                    value="network"
                    className="mt-5"
                >

                    <InfoCard title="Database Network Endpoint">

                        <Field label="Private IP" value={db.ipAddress} copyable />

                        <Field label="Hostname Label" value={db.hostnameLabel} copyable />

                        <Field label="MySQL Port" value={db.port?.toString()} />

                        <Field label="MySQL X Protocol Port" value={db.portX?.toString()} />

                        <Field label="Subnet OCID" value={db.subnetId} copyable />

                        {db.ipAddress && db.port && (

                            <div className="rounded-lg bg-muted p-4">

                                <p className="mb-2 text-sm font-medium">

                                    MySQL Connection Command

                                </p>

                                <code className="break-all text-sm">

                                    mysql -h {db.ipAddress} -P {db.port} -u YOUR_USERNAME -p

                                </code>

                            </div>

                        )}

                    </InfoCard>

                </TabsContent>

                <TabsContent
                    value="cluster"
                    className="mt-5"
                >

                    <InfoCard title="HeatWave Cluster">

                        {!db.heatWaveClusterAttached ? (

                            <p className="text-muted-foreground">

                                No HeatWave cluster is attached to this DB system.

                            </p>

                        ) : clusterQuery.isFetching ? (

                            <Skeleton className="h-32" />

                        ) : clusterQuery.isError ? (

                            <p className="text-destructive">

                                Unable to load HeatWave cluster.

                            </p>

                        ) : (

                            <pre className="max-h-96 overflow-auto rounded-lg bg-muted p-4 text-xs">

                                {JSON.stringify(
                                    clusterQuery.data,
                                    null,
                                    2,
                                )}

                            </pre>

                        )}

                    </InfoCard>

                </TabsContent>

                <TabsContent
                    value="tags"
                    className="mt-5"
                >

                    <InfoCard title="Resource Tags">

                        <pre className="overflow-auto rounded-lg bg-muted p-4 text-xs">

                            {JSON.stringify({

                                freeformTags: db.freeformTags,

                                definedTags: db.definedTags,

                            }, null, 2)}

                        </pre>

                    </InfoCard>

                </TabsContent>

                <TabsContent
                    value="raw"
                    className="mt-5"
                >

                    <InfoCard title="Stored DB System Details">

                        {detailsQuery.isFetching ? (

                            <Skeleton className="h-48" />

                        ) : detailsQuery.isError ? (

                            <p className="text-destructive">

                                Unable to load database details.

                            </p>

                        ) : (

                            <pre className="max-h-[600px] overflow-auto rounded-lg bg-muted p-4 text-xs">

                                {JSON.stringify(
                                    detailsQuery.data,
                                    null,
                                    2,
                                )}

                            </pre>

                        )}

                    </InfoCard>

                </TabsContent>

            </Tabs>

            <Dialog

                open={pendingAction !== null}

                onOpenChange={open => {

                    if (!open && !actionState.isLoading) {

                        setPendingAction(null);
                    }
                }}

            >

                <DialogContent>

                    <DialogHeader>

                        <DialogTitle>

                            Confirm {pendingAction}

                        </DialogTitle>

                        <DialogDescription>

                            This operation will affect the actual Oracle database.
                            Stopping or restarting may interrupt application connections.

                        </DialogDescription>

                    </DialogHeader>

                    <DialogFooter>

                        <Button

                            variant="outline"

                            disabled={actionState.isLoading}

                            onClick={() => setPendingAction(null)}

                        >

                            Cancel

                        </Button>

                        <Button

                            disabled={actionState.isLoading}

                            onClick={() => void handleAction()}

                        >

                            {actionState.isLoading
                                ? "Submitting..."
                                : "Confirm"}

                        </Button>

                    </DialogFooter>

                </DialogContent>

            </Dialog>

            <Dialog

                open={deleteOpen}

                onOpenChange={open => {

                    if (!deleteState.isLoading) {

                        setDeleteOpen(open);
                    }
                }}

            >

                <DialogContent>

                    <DialogHeader>

                        <DialogTitle>

                            Delete MySQL DB System

                        </DialogTitle>

                        <DialogDescription>

                            This requests deletion of the actual OCI database,
                            not just its local record. Verify your backups before proceeding.

                        </DialogDescription>

                    </DialogHeader>

                    <p className="text-sm">

                        Type <strong>{db.displayName}</strong> to confirm.

                    </p>

                    <Input

                        value={deleteConfirmation}

                        onChange={event =>
                            setDeleteConfirmation(event.target.value)
                        }

                    />

                    <DialogFooter>

                        <Button

                            variant="outline"

                            disabled={deleteState.isLoading}

                            onClick={() => setDeleteOpen(false)}

                        >

                            Cancel

                        </Button>

                        <Button

                            variant="destructive"

                            disabled={
                                deleteState.isLoading ||
                                deleteConfirmation !== db.displayName
                            }

                            onClick={() => void handleDelete()}

                        >

                            {deleteState.isLoading
                                ? "Submitting..."
                                : "Delete Database"}

                        </Button>

                    </DialogFooter>

                </DialogContent>

            </Dialog>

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

function Field({

    label,
    value,
    copyable = false,

}: {

    label: string;

    value?: string | null;

    copyable?: boolean;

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

                {copyable && value && (

                    <Button

                        variant="ghost"

                        size="icon"

                        className="size-7"

                        onClick={() =>
                            void copyToClipboard(value, label)
                        }

                    >

                        <Copy className="size-3.5" />

                    </Button>

                )}

            </div>

        </div>
    );
}