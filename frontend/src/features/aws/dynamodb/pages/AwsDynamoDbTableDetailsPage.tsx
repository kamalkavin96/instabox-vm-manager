import { useState } from "react";

import {
    ArrowLeft,
    Database,
    Pencil,
    Trash2,
    Layers,
    HardDrive,
    ShieldCheck,
    RefreshCw,
} from "lucide-react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import AppPageHeader from "@/components/common/AppPageHeader";
import AppStatCard from "@/components/common/AppStatCard";

import { Button } from "@/components/ui/button";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import {
    useGetAwsDynamoDbTableQuery,
    useGetAwsDynamoDbTableDetailsQuery,
} from "../api/awsDynamoDbApi";

import AwsDynamoDbStatusBadge from "../components/AwsDynamoDbStatusBadge";
import AwsDynamoDbTableFormModal from "../components/AwsDynamoDbTableFormModal";
import DeleteDynamoDbTableModal from "../components/DeleteDynamoDbTableModal";
import SyncAwsDynamoDbButton from "../components/SyncAwsDynamoDbButton";

import {
    formatBytes,
    formatDate,
    formatNumber,
} from "../utils/dynamoDbUtils";

interface DetailFieldProps {

    label: string;

    value?: string | number | boolean | null;
}

function DetailField({
    label,
    value,
}: DetailFieldProps) {

    return (

        <div className="min-w-0 space-y-1 rounded-lg border p-3">

            <p className="text-xs text-muted-foreground">
                {label}
            </p>

            <p className="break-all text-sm font-medium">
                {value == null
                    ? "—"
                    : typeof value === "boolean"
                        ? value ? "Enabled" : "Disabled"
                        : String(value)}
            </p>

        </div>
    );
}

function JsonViewer({
    data,
}: {
    data: unknown;
}) {

    return (

        <pre className="max-h-[500px] min-w-0 overflow-auto rounded-lg border bg-muted/30 p-4 text-xs">

            {JSON.stringify(data, null, 2)}

        </pre>
    );
}

export default function AwsDynamoDbTableDetailsPage() {

    const navigate = useNavigate();

    const {
        accountId,
        region,
        tableName,
    } = useParams<{
        accountId: string;
        region: string;
        tableName: string;
    }>();

    const id = Number(accountId);

    const valid =
        Number.isSafeInteger(id) &&
        id > 0 &&
        Boolean(region) &&
        Boolean(tableName);

    const identifier = {

        accountId: id,

        region: region ?? "",

        tableName: tableName ?? "",
    };

    const [tab, setTab] = useState("overview");

    const [editOpen, setEditOpen] = useState(false);

    const [deleteOpen, setDeleteOpen] = useState(false);

    const {
        currentData: table,
        isLoading,
        isError,
        refetch,
    } = useGetAwsDynamoDbTableQuery(identifier, {
        skip: !valid,
    });

    const {
        currentData: liveDetails,
        isFetching: liveFetching,
        isError: liveError,
        refetch: refetchLive,
    } = useGetAwsDynamoDbTableDetailsQuery(identifier, {
        skip: !valid || tab !== "live",
    });

    if (!valid) {

        return (
            <div className="p-6 text-sm text-destructive">
                Invalid DynamoDB table identifier.
            </div>
        );
    }

    if (isLoading) {

        return (
            <div className="h-72 animate-pulse rounded-xl border bg-muted/30" />
        );
    }

    if (isError || !table) {

        return (

            <div className="space-y-4 rounded-xl border p-6">

                <p className="text-sm">
                    DynamoDB table is unavailable in local inventory.
                </p>

                <div className="flex flex-wrap gap-2">

                    <Button
                        variant="outline"
                        onClick={() => navigate("/aws/dynamodb")}
                    >
                        Back to Tables
                    </Button>

                    <SyncAwsDynamoDbButton
                        {...identifier}
                        label="Synchronize Table"
                    />

                    <Button
                        variant="outline"
                        onClick={() => refetch()}
                    >
                        Retry
                    </Button>

                </div>

            </div>
        );
    }

    const details = table.tableDetails ?? {};

    const globalIndexes =
        Array.isArray(details.globalSecondaryIndexes)
            ? details.globalSecondaryIndexes
            : [];

    const localIndexes =
        Array.isArray(details.localSecondaryIndexes)
            ? details.localSecondaryIndexes
            : [];

    const active = table.tableStatus === "ACTIVE";

    return (

        <div className="min-w-0 space-y-5">

            <AppPageHeader
                title={table.tableName}
                subtitle={`${table.region} · AWS DynamoDB`}
                icon={<Database className="size-5" />}
                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            size="sm"
                            className="gap-2"
                            onClick={() =>
                                navigate("/aws/dynamodb")
                            }
                        >
                            <ArrowLeft className="size-4" />
                            Back
                        </Button>

                        <SyncAwsDynamoDbButton
                            {...identifier}
                        />

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={!active}
                            className="gap-2"
                            onClick={() => setEditOpen(true)}
                        >
                            <Pencil className="size-3.5" />
                            Edit
                        </Button>

                        <Button
                            variant="destructive"
                            size="sm"
                            disabled={!active}
                            className="gap-2"
                            onClick={() => setDeleteOpen(true)}
                        >
                            <Trash2 className="size-3.5" />
                            Delete
                        </Button>

                    </div>
                }
            />

            <div className="flex flex-wrap items-center gap-3">

                <AwsDynamoDbStatusBadge
                    status={table.tableStatus}
                />

                <span className="text-xs text-muted-foreground">
                    Last sync: {formatDate(table.syncedAt)}
                </span>

            </div>

            {!active && (

                <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-muted-foreground">

                    AWS table operations are asynchronous.
                    Synchronize this table again to check its latest status.

                </div>

            )}

            {/* STATISTICS */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

                <AppStatCard
                    title="Approx. Items"
                    value={formatNumber(table.itemCount)}
                    icon={<Layers className="size-5" />}
                    color="blue"
                />

                <AppStatCard
                    title="Storage"
                    value={formatBytes(table.tableSizeBytes)}
                    icon={<HardDrive className="size-5" />}
                    color="violet"
                />

                <AppStatCard
                    title="Secondary Indexes"
                    value={globalIndexes.length + localIndexes.length}
                    icon={<Database className="size-5" />}
                    color="cyan"
                />

                <AppStatCard
                    title="Deletion Protection"
                    value={
                        table.deletionProtectionEnabled
                            ? "Enabled"
                            : "Disabled"
                    }
                    icon={<ShieldCheck className="size-5" />}
                    color={
                        table.deletionProtectionEnabled
                            ? "green"
                            : "amber"
                    }
                />

            </div>

            <Tabs
                value={tab}
                onValueChange={setTab}
                className="min-w-0"
            >

                <div className="max-w-full overflow-x-auto">

                    <TabsList className="w-max">

                        <TabsTrigger value="overview">
                            Overview
                        </TabsTrigger>

                        <TabsTrigger value="indexes">
                            Indexes
                        </TabsTrigger>

                        <TabsTrigger value="capacity">
                            Capacity
                        </TabsTrigger>

                        <TabsTrigger value="streams">
                            Streams
                        </TabsTrigger>

                        <TabsTrigger value="live">
                            Live Details
                        </TabsTrigger>

                        <TabsTrigger value="raw">
                            Raw JSON
                        </TabsTrigger>

                    </TabsList>

                </div>

                {/* OVERVIEW */}

                <TabsContent value="overview" className="mt-4">

                    <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">

                        <DetailField
                            label="Table Name"
                            value={table.tableName}
                        />

                        <DetailField
                            label="Table ID"
                            value={table.tableId}
                        />

                        <DetailField
                            label="Region"
                            value={table.region}
                        />

                        <DetailField
                            label="Partition Key"
                            value={`${table.partitionKey} (${table.partitionKeyType})`}
                        />

                        <DetailField
                            label="Sort Key"
                            value={
                                table.sortKey
                                    ? `${table.sortKey} (${table.sortKeyType})`
                                    : "Not configured"
                            }
                        />

                        <DetailField
                            label="Table Class"
                            value={table.tableClass}
                        />

                        <DetailField
                            label="Created At"
                            value={formatDate(table.awsCreatedAt)}
                        />

                        <DetailField
                            label="Deletion Protection"
                            value={table.deletionProtectionEnabled}
                        />

                        <DetailField
                            label="Status"
                            value={table.tableStatus}
                        />

                        <div className="md:col-span-2 xl:col-span-3">

                            <DetailField
                                label="Table ARN"
                                value={table.tableArn}
                            />

                        </div>

                    </div>

                </TabsContent>

                {/* INDEXES */}

                <TabsContent value="indexes" className="mt-4 space-y-4">

                    <section className="space-y-3 rounded-xl border bg-card p-4">

                        <h3 className="text-sm font-semibold">
                            Global Secondary Indexes ({globalIndexes.length})
                        </h3>

                        {globalIndexes.length === 0 ? (

                            <p className="text-xs text-muted-foreground">
                                No global secondary indexes configured.
                            </p>

                        ) : (

                            <JsonViewer data={globalIndexes} />

                        )}

                    </section>

                    <section className="space-y-3 rounded-xl border bg-card p-4">

                        <h3 className="text-sm font-semibold">
                            Local Secondary Indexes ({localIndexes.length})
                        </h3>

                        {localIndexes.length === 0 ? (

                            <p className="text-xs text-muted-foreground">
                                No local secondary indexes configured.
                            </p>

                        ) : (

                            <JsonViewer data={localIndexes} />

                        )}

                    </section>

                </TabsContent>

                {/* CAPACITY */}

                <TabsContent value="capacity" className="mt-4 space-y-4">

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">

                        <DetailField
                            label="Billing Mode"
                            value={
                                table.billingMode === "PAY_PER_REQUEST"
                                    ? "On-demand"
                                    : "Provisioned"
                            }
                        />

                        <DetailField
                            label="Read Capacity Units"
                            value={
                                table.billingMode === "PROVISIONED"
                                    ? table.readCapacityUnits
                                    : "Managed automatically"
                            }
                        />

                        <DetailField
                            label="Write Capacity Units"
                            value={
                                table.billingMode === "PROVISIONED"
                                    ? table.writeCapacityUnits
                                    : "Managed automatically"
                            }
                        />

                    </div>

                    <Button
                        variant="outline"
                        disabled={!active}
                        onClick={() => setEditOpen(true)}
                    >
                        Edit Capacity
                    </Button>

                </TabsContent>

                {/* STREAMS */}

                <TabsContent value="streams" className="mt-4 space-y-4">

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">

                        <DetailField
                            label="Streams"
                            value={table.streamEnabled}
                        />

                        <DetailField
                            label="Stream View Type"
                            value={table.streamViewType}
                        />

                        <div className="md:col-span-2">

                            <DetailField
                                label="Latest Stream ARN"
                                value={table.streamArn}
                            />

                        </div>

                    </div>

                    <Button
                        variant="outline"
                        disabled={!active}
                        onClick={() => setEditOpen(true)}
                    >
                        Configure Streams
                    </Button>

                </TabsContent>

                {/* LIVE DETAILS */}

                <TabsContent value="live" className="mt-4 space-y-3">

                    <div className="flex justify-end">

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={liveFetching}
                            onClick={() => refetchLive()}
                            className="gap-2"
                        >

                            <RefreshCw
                                className={`size-4 ${liveFetching ? "animate-spin" : ""}`}
                            />

                            Refresh Live Details

                        </Button>

                    </div>

                    {liveError ? (

                        <p className="text-sm text-destructive">
                            Unable to fetch live AWS table details.
                        </p>

                    ) : liveFetching && !liveDetails ? (

                        <div className="h-48 animate-pulse rounded-lg bg-muted" />

                    ) : (

                        <JsonViewer data={liveDetails ?? {}} />

                    )}

                </TabsContent>

                {/* RAW JSON */}

                <TabsContent value="raw" className="mt-4">

                    <JsonViewer data={table} />

                </TabsContent>

            </Tabs>

            <AwsDynamoDbTableFormModal
                open={editOpen}
                table={table}
                onClose={() => setEditOpen(false)}
            />

            <DeleteDynamoDbTableModal
                open={deleteOpen}
                table={table}
                onClose={() => setDeleteOpen(false)}
            />

        </div>
    );
}