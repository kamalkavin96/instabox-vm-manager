import { useState } from "react";

import {

    useNavigate,

    useParams,

} from "react-router-dom";

import {

    ArrowLeft,

    Copy,

    Network,

    Pencil,

    RefreshCw,

    Terminal,

    Trash2,

} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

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

    useGetCloudflareMeshNodeQuery,

    useGetCloudflareMeshNodeDetailsQuery,

    useGetCloudflareMeshConnectionsQuery,

    useGetCloudflareMeshConfigurationQuery,

    useSyncCloudflareMeshNodeMutation,

} from "../api/cloudflareMeshApi";

import {

    formatDate,

    copyToClipboard,

    getErrorMessage,

} from "../../accounts/utils/account.utils";

import { MeshStatusBadge } from "../components/MeshStatusBadge";
import { MeshNodeFormModal } from "../components/MeshNodeFormModal";
import { MeshInstallationModal } from "../components/MeshInstallationModal";
import { DeleteMeshNodeModal } from "../components/DeleteMeshNodeModal";
import { MeshJsonPanel } from "../components/MeshJsonPanel";

export default function CloudflareMeshDetailsPage() {

    const navigate = useNavigate();

    const {

        accountId = "",

        nodeId = "",

    } = useParams();

    const params = {

        accountId,

        nodeId,

    };

    const validParams = Boolean(accountId && nodeId);

    const [tab, setTab] = useState("overview");

    const [action, setAction] = useState<
        "edit" | "install" | "delete" | null
    >(null);

    const nodeQuery = useGetCloudflareMeshNodeQuery(

        params,

        {
            skip: !validParams,
        }

    );

    const detailsQuery =
        useGetCloudflareMeshNodeDetailsQuery(

            params,

            {
                skip: !validParams || tab !== "jsonb",
            }

        );

    const connectionsQuery =
        useGetCloudflareMeshConnectionsQuery(

            params,

            {

                skip: !validParams || tab !== "connections",

                pollingInterval:
                    tab === "connections" ? 15000 : 0,

            }

        );

    const configurationQuery =
        useGetCloudflareMeshConfigurationQuery(

            params,

            {
                skip: !validParams || tab !== "configuration",
            }

        );

    const [syncNode, { isLoading: syncing }] =
        useSyncCloudflareMeshNodeMutation();

    const node = nodeQuery.currentData;

    const handleSync = async () => {

        try {

            await syncNode(params).unwrap();

            toast.success("Mesh node synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Synchronization failed")
            );
        }
    };

    if (!validParams) {

        return <p>Invalid Mesh node identifier.</p>;
    }

    if (nodeQuery.isFetching && !node) {

        return (

            <div className="space-y-4">

                <Skeleton className="h-20" />

                <Skeleton className="h-64" />

            </div>

        );
    }

    if (!node || nodeQuery.isError) {

        return (

            <div className="space-y-4">

                <p>Unable to load Mesh node.</p>

                <Button
                    variant="outline"
                    onClick={() => navigate("/cloudflare/mesh")}
                >

                    Back to Mesh Nodes

                </Button>

            </div>

        );
    }

    const overviewRows = [

        ["Node Name", node.name],

        ["Node ID", node.nodeId],

        ["Account ID", node.accountId],

        ["Connector Type", node.tunnelType],

        ["Created", formatDate(node.nodeCreatedAt)],

        ["Connections Active Since",
            formatDate(node.connectionsActiveAt)],

        ["Connections Inactive Since",
            formatDate(node.connectionsInactiveAt)],

        ["Last Synchronized", formatDate(node.syncedAt)],

    ];

    return (

        <div className="space-y-6">

            <Button
                variant="ghost"
                onClick={() => navigate("/cloudflare/mesh")}
            >

                <ArrowLeft className="size-4" />

                Mesh Nodes

            </Button>

            <AppPageHeader
                title={node.name}
                subtitle="Cloudflare Mesh Node"
                actions={

                    <div className="flex flex-wrap gap-2">

                        <MeshStatusBadge status={node.status} />

                        <Button
                            variant="outline"
                            disabled={syncing}
                            onClick={handleSync}
                        >

                            <RefreshCw
                                className={
                                    syncing
                                        ? "size-4 animate-spin"
                                        : "size-4"
                                }
                            />

                            Sync

                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => setAction("edit")}
                        >

                            <Pencil className="size-4" />

                            Rename

                        </Button>

                        <Button
                            onClick={() => setAction("install")}
                        >

                            <Terminal className="size-4" />

                            Install Node

                        </Button>

                        <Button
                            variant="destructive"
                            onClick={() => setAction("delete")}
                        >

                            <Trash2 className="size-4" />

                            Delete

                        </Button>

                    </div>

                }
            />

            <Tabs
                value={tab}
                onValueChange={setTab}
            >

                <TabsList className="flex h-auto flex-wrap">

                    <TabsTrigger value="overview">

                        Overview

                    </TabsTrigger>

                    <TabsTrigger value="connections">

                        Connections

                    </TabsTrigger>

                    <TabsTrigger value="configuration">

                        HA Configuration

                    </TabsTrigger>

                    <TabsTrigger value="installation">

                        Installation

                    </TabsTrigger>

                    <TabsTrigger value="jsonb">

                        Raw JSON

                    </TabsTrigger>

                </TabsList>

                <TabsContent value="overview">

                    <Card>

                        <CardHeader>

                            <CardTitle>

                                Node Information

                            </CardTitle>

                        </CardHeader>

                        <CardContent className="space-y-3">

                            {overviewRows.map(([label, value]) => (

                                <div
                                    key={label}
                                    className="flex flex-wrap items-center justify-between gap-3 border-b py-2 last:border-b-0"
                                >

                                    <span className="text-sm text-muted-foreground">

                                        {label}

                                    </span>

                                    <div className="flex items-center gap-2">

                                        <span className="break-all text-sm font-medium">

                                            {value ?? "—"}

                                        </span>

                                        {label === "Node ID" && (

                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() =>
                                                    copyToClipboard(
                                                        node.nodeId,
                                                        "Node ID"
                                                    )
                                                }
                                            >

                                                <Copy className="size-4" />

                                            </Button>

                                        )}

                                    </div>

                                </div>

                            ))}

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="connections">

                    {connectionsQuery.isFetching
                        && !connectionsQuery.currentData ? (

                            <Skeleton className="h-48" />

                        ) : connectionsQuery.isError ? (

                            <Button
                                variant="outline"
                                onClick={() => connectionsQuery.refetch()}
                            >

                                Retry Connections

                            </Button>

                        ) : (

                            <div className="space-y-4">

                                <div className="flex items-center justify-between">

                                    <h3 className="font-semibold">

                                        Node Connections

                                    </h3>

                                    <Badge variant="secondary">

                                        Auto-refresh: 15s

                                    </Badge>

                                </div>

                                {(connectionsQuery.currentData ?? []).length === 0 && (

                                    <Card>

                                        <CardContent className="py-8 text-center">

                                            No active connection records.

                                        </CardContent>

                                    </Card>

                                )}

                                {(connectionsQuery.currentData ?? []).map(

                                    (connector, index) => (

                                        <Card key={connector.id ?? index}>

                                            <CardHeader>

                                                <CardTitle className="flex items-center gap-2">

                                                    <Network className="size-5 text-orange-500" />

                                                    Connector {index + 1}

                                                </CardTitle>

                                            </CardHeader>

                                            <CardContent className="space-y-3">

                                                <p className="break-all font-mono text-xs">

                                                    {connector.id}

                                                </p>

                                                <div className="grid gap-3 sm:grid-cols-3">

                                                    <div>

                                                        <p className="text-xs text-muted-foreground">

                                                            Architecture

                                                        </p>

                                                        {connector.arch ?? "—"}

                                                    </div>

                                                    <div>

                                                        <p className="text-xs text-muted-foreground">

                                                            Client Version

                                                        </p>

                                                        {connector.version ?? "—"}

                                                    </div>

                                                    <div>

                                                        <p className="text-xs text-muted-foreground">

                                                            HA Status

                                                        </p>

                                                        {connector.ha_status ?? "—"}

                                                    </div>

                                                </div>

                                                {(connector.conns ?? []).map(

                                                    (connection, connectionIndex) => (

                                                        <div
                                                            key={connection.id ?? connectionIndex}
                                                            className="rounded-lg border p-3 text-sm"
                                                        >

                                                            <p>

                                                                Data Center: {connection.colo_name ?? "—"}

                                                            </p>

                                                            <p>

                                                                Origin IP: {connection.origin_ip ?? "—"}

                                                            </p>

                                                            <p>

                                                                Connected: {formatDate(connection.opened_at)}

                                                            </p>

                                                        </div>

                                                    )

                                                )}

                                            </CardContent>

                                        </Card>

                                    )

                                )}

                            </div>

                        )}

                </TabsContent>

                <TabsContent value="configuration">

                    <MeshJsonPanel
                        title="High Availability Configuration"
                        data={configurationQuery.currentData}
                        loading={configurationQuery.isFetching}
                        error={configurationQuery.isError}
                        onRefresh={() => configurationQuery.refetch()}
                    />

                </TabsContent>

                <TabsContent value="installation">

                    <Card>

                        <CardContent className="space-y-4 py-6">

                            <h3 className="font-semibold">

                                Connect a Linux VM

                            </h3>

                            <p className="text-sm text-muted-foreground">

                                Install Cloudflare Mesh and register this
                                server using its dedicated node token.

                            </p>

                            <Button
                                onClick={() => setAction("install")}
                            >

                                <Terminal className="size-4" />

                                View Installation Commands

                            </Button>

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="jsonb">

                    <MeshJsonPanel
                        title="Mesh Node Metadata"
                        data={detailsQuery.currentData}
                        loading={detailsQuery.isFetching}
                        error={detailsQuery.isError}
                        onRefresh={() => detailsQuery.refetch()}
                    />

                </TabsContent>

            </Tabs>

            {action === "edit" && (

                <MeshNodeFormModal
                    accountId={accountId}
                    node={node}
                    open
                    onOpenChange={open => {

                        if (!open) setAction(null);

                    }}
                />

            )}

            {action === "install" && (

                <MeshInstallationModal
                    node={node}
                    open
                    onOpenChange={open => {

                        if (!open) setAction(null);

                    }}
                />

            )}

            {action === "delete" && (

                <DeleteMeshNodeModal
                    node={node}
                    open
                    onOpenChange={open => {

                        if (!open) setAction(null);

                    }}
                />

            )}

        </div>

    );
}