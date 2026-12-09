import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    ArrowLeft,
    ArrowRightLeft,
    Copy,
    Database,
    Folder,
    FolderTree,
    Pencil,
    Plus,
    RefreshCw,
    Server,
    Trash2,
} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import {
    useGetOracleCompartmentQuery,
    useGetOracleCompartmentChildrenQuery,
    useGetOracleCompartmentDetailsQuery,
    useGetOracleCompartmentsByTenancyQuery,
    useSyncOracleCompartmentMutation,
} from "../api/oracleCompartmentApi";

import {
    formatDate,
    copyToClipboard,
    getErrorMessage,
    getCompartmentPath,
    getCompartmentRoute,
} from "../utils/compartment.utils";

import CompartmentStatusBadge from "../components/CompartmentStatusBadge";
import CompartmentFormModal from "../components/CompartmentFormModal";
import DeleteCompartmentModal from "../components/DeleteCompartmentModal";
import MoveCompartmentModal from "../components/MoveCompartmentModal";
import CompartmentCard from "../components/CompartmentCard";


import {
    useGetOracleInstancesByCompartmentQuery,
} from "../../instances";

export default function OracleCompartmentDetailsPage() {

    const {
        tenancyId = "",
        compartmentId = "",
    } = useParams<{
        tenancyId: string;
        compartmentId: string;
    }>();

    const navigate = useNavigate();

    const [tab, setTab] = useState("overview");

    const [editOpen, setEditOpen] = useState(false);
    const [createOpen, setCreateOpen] = useState(false);
    const [moveOpen, setMoveOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const validParams = Boolean(
        tenancyId && compartmentId,
    );

    const args = {
        tenancyId,
        compartmentId,
    };

    const {
        currentData: compartment,
        isLoading,
        error,
        refetch,
    } = useGetOracleCompartmentQuery(args, {
        skip: !validParams,
    });

    const {
        currentData: compartments = [],
    } = useGetOracleCompartmentsByTenancyQuery(
        tenancyId,
        { skip: !tenancyId },
    );

    const instancesQuery =
        useGetOracleInstancesByCompartmentQuery(
            {
                tenancyId,
                compartmentId,
            },
            {
                skip: !tenancyId || !compartmentId,
            },
        );

    const instanceCount =
        instancesQuery.currentData?.filter(
            (item) =>
                item.lifecycleState !== "TERMINATED",
        ).length;



    const childrenQuery =
        useGetOracleCompartmentChildrenQuery(args, {
            skip: !validParams,
        });

    const detailsQuery =
        useGetOracleCompartmentDetailsQuery(args, {
            skip: !validParams || tab !== "raw",
        });

    const [sync, { isLoading: syncing }] =
        useSyncOracleCompartmentMutation();

    async function handleSync() {

        try {

            await sync(args).unwrap();

            toast.success("Compartment synchronized");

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

    if (error || !compartment) {

        return (
            <div className="space-y-4">

                <Button
                    variant="outline"
                    onClick={() =>
                        navigate("/oracle/compartments")
                    }
                >
                    <ArrowLeft className="size-4" />
                    Back
                </Button>

                <p className="rounded-lg border p-8 text-destructive">
                    {getErrorMessage(error, "Compartment not found")}
                </p>

                {validParams && (
                    <Button onClick={() => void refetch()}>
                        Retry
                    </Button>
                )}

            </div>
        );
    }

    const active = compartment.lifecycleState === "ACTIVE";

    const mutable = active && !compartment.rootCompartment;

    const children = childrenQuery.currentData ?? [];

    const parent = compartments.find(
        (item) =>
            item.compartmentId === compartment.parentCompartmentId,
    );

    return (
        <div className="space-y-6">

            <AppPageHeader
                title={compartment.name}
                subtitle={getCompartmentPath(
                    compartment,
                    compartments,
                )}
                actions={
                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate(
                                    `/oracle/compartments?tenancyId=${encodeURIComponent(tenancyId)}`,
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
                                className={`size-4 ${syncing ? "animate-spin" : ""
                                    }`}
                            />

                            Sync
                        </Button>

                        {mutable && (

                            <>

                                <Button
                                    variant="outline"
                                    onClick={() => setEditOpen(true)}
                                >
                                    <Pencil className="size-4" />
                                    Edit
                                </Button>

                                <Button
                                    variant="outline"
                                    onClick={() => setMoveOpen(true)}
                                >
                                    <ArrowRightLeft className="size-4" />
                                    Move
                                </Button>

                                <Button
                                    variant="outline"
                                    className="text-destructive"
                                    onClick={() => setDeleteOpen(true)}
                                >
                                    <Trash2 className="size-4" />
                                    Delete
                                </Button>

                            </>

                        )}

                    </div>
                }
            />

            <Card>

                <CardContent className="flex flex-wrap items-start gap-5 p-6">

                    <div className="rounded-2xl bg-amber-500/10 p-5">

                        <Folder className="size-10 text-amber-600" />

                    </div>

                    <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-3">

                            <h2 className="text-2xl font-semibold">
                                {compartment.name}
                            </h2>

                            <CompartmentStatusBadge
                                status={compartment.lifecycleState}
                            />

                            {compartment.rootCompartment && (
                                <Badge variant="secondary">
                                    Root Compartment
                                </Badge>
                            )}

                        </div>

                        <p className="mt-2 text-sm text-muted-foreground">
                            {compartment.description || "No description"}
                        </p>

                        <div className="mt-3 flex items-center gap-2">

                            <code className="break-all text-xs">
                                {compartment.compartmentId}
                            </code>

                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Copy OCID"
                                onClick={() =>
                                    void copyToClipboard(
                                        compartment.compartmentId,
                                        "Compartment OCID",
                                    )
                                }
                            >
                                <Copy className="size-4" />
                            </Button>

                        </div>

                    </div>

                    <Button
                        disabled={!active}
                        onClick={() => setCreateOpen(true)}
                    >
                        <Plus className="size-4" />
                        Create Child
                    </Button>

                </CardContent>

            </Card>

            <Tabs
                value={tab}
                onValueChange={setTab}
                className="space-y-5"
            >

                <TabsList>

                    <TabsTrigger value="overview">
                        Overview
                    </TabsTrigger>

                    <TabsTrigger value="children">
                        Children
                    </TabsTrigger>

                    <TabsTrigger value="resources">
                        Resources
                    </TabsTrigger>

                    <TabsTrigger value="tags">
                        Tags
                    </TabsTrigger>

                    <TabsTrigger value="raw">
                        Raw JSON
                    </TabsTrigger>

                </TabsList>

                <TabsContent value="overview">

                    <div className="grid gap-4 lg:grid-cols-2">

                        <Card>

                            <CardHeader>
                                <CardTitle>
                                    Compartment Information
                                </CardTitle>
                            </CardHeader>

                            <CardContent className="space-y-5">

                                <Detail
                                    label="Name"
                                    value={compartment.name}
                                />

                                <Detail
                                    label="Description"
                                    value={compartment.description}
                                />

                                <Detail
                                    label="Lifecycle State"
                                    value={compartment.lifecycleState}
                                />

                                <Detail
                                    label="Accessible"
                                    value={
                                        compartment.accessible === true
                                            ? "Yes"
                                            : compartment.accessible === false
                                                ? "No"
                                                : "Unknown"
                                    }
                                />

                            </CardContent>

                        </Card>

                        <Card>

                            <CardHeader>
                                <CardTitle>
                                    Hierarchy
                                </CardTitle>
                            </CardHeader>

                            <CardContent className="space-y-5">

                                <Detail
                                    label="Tenancy OCID"
                                    value={tenancyId}
                                />

                                <Detail
                                    label="Parent Compartment"
                                    value={
                                        parent?.name ??
                                        compartment.parentCompartmentId ??
                                        "None"
                                    }
                                />

                                {parent && (

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            navigate(
                                                getCompartmentRoute(
                                                    tenancyId,
                                                    parent.compartmentId,
                                                ),
                                            )
                                        }
                                    >
                                        <FolderTree className="size-4" />
                                        Open Parent
                                    </Button>

                                )}

                                <Detail
                                    label="Child Compartments"
                                    value={
                                        childrenQuery.isError
                                            ? "Unavailable"
                                            : childrenQuery.isLoading
                                                ? "Loading..."
                                                : String(children.length)
                                    }
                                />

                                <Detail
                                    label="Created At"
                                    value={formatDate(
                                        compartment.compartmentCreatedAt,
                                    )}
                                />

                                <Detail
                                    label="Last Synchronized"
                                    value={formatDate(
                                        compartment.syncedAt,
                                    )}
                                />

                            </CardContent>

                        </Card>

                    </div>

                </TabsContent>

                <TabsContent value="children">

                    {childrenQuery.isLoading ? (

                        <Skeleton className="h-48 w-full" />

                    ) : childrenQuery.error ? (

                        <p className="text-destructive">
                            {getErrorMessage(childrenQuery.error)}
                        </p>

                    ) : children.length === 0 ? (

                        <div className="rounded-lg border border-dashed p-12 text-center">

                            <p className="text-muted-foreground">
                                No child compartments
                            </p>

                            <Button
                                className="mt-4"
                                disabled={!active}
                                onClick={() => setCreateOpen(true)}
                            >
                                Create Child Compartment
                            </Button>

                        </div>

                    ) : (

                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                            {children.map((child) => (

                                <CompartmentCard
                                    key={child.compartmentId}
                                    compartment={child}
                                    childCount={
                                        compartments.filter(
                                            (item) =>
                                                item.parentCompartmentId === child.compartmentId,
                                        ).length
                                    }
                                />

                            ))}

                        </div>

                    )}

                </TabsContent>

                <TabsContent value="resources">

                    <div className="grid gap-4 md:grid-cols-2">

                        <Card>

                            <CardContent className="space-y-3 p-5">

                                <div className="flex items-center justify-between">

                                    <Server className="size-8 text-blue-500" />

                                    {instancesQuery.isFetching ? (

                                        <Skeleton className="h-8 w-12" />

                                    ) : (

                                        <span className="text-2xl font-semibold">

                                            {instancesQuery.isError
                                                ? "—"
                                                : instanceCount ?? "—"}

                                        </span>

                                    )}

                                </div>

                                <h3 className="font-semibold">
                                    Compute Instances
                                </h3>

                                <p className="text-sm text-muted-foreground">
                                    Manage virtual machines inside this compartment.
                                </p>

                                <Button
                                    variant="outline"
                                    onClick={() =>
                                        navigate(
                                            `/oracle/instances?tenancyId=${encodeURIComponent(tenancyId)}&compartmentId=${encodeURIComponent(compartmentId)}`,
                                        )
                                    }
                                >
                                    Manage Instances
                                </Button>

                            </CardContent>

                        </Card>

                        <Card>

                            <CardContent className="space-y-3 p-5">

                                <Database className="size-8 text-emerald-500" />

                                <h3 className="font-semibold">
                                    MySQL HeatWave
                                </h3>

                                <p className="text-sm text-muted-foreground">
                                    Manage database systems inside this compartment.
                                </p>

                                <Button disabled variant="outline">
                                    Coming Soon
                                </Button>

                            </CardContent>

                        </Card>

                    </div>

                </TabsContent>

                <TabsContent value="tags">

                    <div className="grid gap-4 lg:grid-cols-2">

                        <Card>

                            <CardHeader>
                                <CardTitle>Free-form Tags</CardTitle>
                            </CardHeader>

                            <CardContent className="space-y-3">

                                {Object.entries(
                                    compartment.freeformTags ?? {},
                                ).map(([key, value]) => (

                                    <div
                                        key={key}
                                        className="flex justify-between gap-3 rounded-md bg-muted/40 p-3 text-sm"
                                    >
                                        <span className="font-medium">
                                            {key}
                                        </span>

                                        <span className="break-all">
                                            {value}
                                        </span>
                                    </div>

                                ))}

                                {Object.keys(
                                    compartment.freeformTags ?? {},
                                ).length === 0 && (
                                        <p className="text-sm text-muted-foreground">
                                            No free-form tags
                                        </p>
                                    )}

                            </CardContent>

                        </Card>

                        <Card>

                            <CardHeader>
                                <CardTitle>Defined Tags</CardTitle>
                            </CardHeader>

                            <CardContent>

                                <pre className="overflow-auto rounded-md bg-muted p-4 text-xs">
                                    {JSON.stringify(
                                        compartment.definedTags ?? {},
                                        null,
                                        2,
                                    )}
                                </pre>

                            </CardContent>

                        </Card>

                    </div>

                </TabsContent>

                <TabsContent value="raw">

                    {detailsQuery.isLoading ? (

                        <Skeleton className="h-48 w-full" />

                    ) : detailsQuery.error ? (

                        <p className="text-destructive">
                            {getErrorMessage(detailsQuery.error)}
                        </p>

                    ) : (

                        <Card>

                            <CardHeader className="flex flex-row items-center justify-between">

                                <CardTitle>
                                    Compartment Metadata
                                </CardTitle>

                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                        void copyToClipboard(
                                            JSON.stringify(
                                                detailsQuery.currentData ?? {},
                                                null,
                                                2,
                                            ),
                                            "jsonb",
                                        )
                                    }
                                >
                                    <Copy className="size-4" />
                                    Copy JSON
                                </Button>

                            </CardHeader>

                            <CardContent>

                                <pre className="max-h-[600px] overflow-auto rounded-md bg-muted p-4 text-xs">
                                    {JSON.stringify(
                                        detailsQuery.currentData ?? {},
                                        null,
                                        2,
                                    )}
                                </pre>

                            </CardContent>

                        </Card>

                    )}

                </TabsContent>

            </Tabs>

            <CompartmentFormModal
                open={createOpen}
                onOpenChange={setCreateOpen}
                tenancyId={tenancyId}
                parentCompartmentId={compartmentId}
            />

            {mutable && (

                <>

                    <CompartmentFormModal
                        open={editOpen}
                        onOpenChange={setEditOpen}
                        tenancyId={tenancyId}
                        compartment={compartment}
                    />

                    <MoveCompartmentModal
                        open={moveOpen}
                        onOpenChange={setMoveOpen}
                        compartment={compartment}
                    />

                    <DeleteCompartmentModal
                        open={deleteOpen}
                        onOpenChange={setDeleteOpen}
                        compartment={compartment}
                    />

                </>

            )}

        </div>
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

            <p className="break-all text-sm font-medium">
                {value || "—"}
            </p>

        </div>
    );
}