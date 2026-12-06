import {
    useState,
    type ReactNode,
} from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    Network,
    ArrowLeft,
    Copy,
    RefreshCw,
    Pencil,
    Trash2,
    AlertCircle,
    Activity,
    Globe,
    Terminal,
    Code2,
    Info,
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
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";

import {
    useGetCloudflareTunnelQuery,
    useGetCloudflareTunnelDetailsQuery,
    useSyncCloudflareTunnelMutation,
} from "../api/cloudflareTunnelApi";

import {
    useGetCloudflareAccountQuery,
} from "../../accounts/api/cloudflareAccountApi";

import {
    TunnelStatusBadge,
} from "../components/TunnelStatusBadge";

import {
    RenameTunnelModal,
} from "../components/RenameTunnelModal";

import {
    DeleteTunnelModal,
} from "../components/DeleteTunnelModal";

import {
    TunnelConfigurationPanel,
} from "../components/TunnelConfigurationPanel";

import {
    TunnelConnectionsPanel,
} from "../components/TunnelConnectionsPanel";

import {
    TunnelInstallationPanel,
} from "../components/TunnelInstallationPanel";

import {
    copyToClipboard,
    formatDate,
    formatConfigSource,
    formatTunnelType,
    getErrorMessage,
} from "../utils/tunnel.utils";

interface DetailRowProps {
    label: string;
    children: ReactNode;
}

function DetailRow({
    label,
    children,
}: DetailRowProps) {

    return (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b py-3 last:border-b-0">

            <span className="text-sm text-muted-foreground">

                {label}

            </span>

            <div className="break-all text-sm font-medium">

                {children}

            </div>

        </div>
    );
}

export default function CloudflareTunnelDetailsPage() {

    const navigate = useNavigate();

    const {
        accountId = "",
        tunnelId = "",
    } = useParams<{
        accountId: string;
        tunnelId: string;
    }>();

    const params = {
        accountId,
        tunnelId,
    };

    const validParams =
        Boolean(accountId && tunnelId);

    const [activeTab, setActiveTab] =
        useState("overview");

    const [renameOpen, setRenameOpen] =
        useState(false);

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const {
        currentData: tunnel,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetCloudflareTunnelQuery(params, {

        skip: !validParams,

    });

    const account =
        useGetCloudflareAccountQuery(accountId, {

            skip: !accountId,

        });

    const details =
        useGetCloudflareTunnelDetailsQuery(params, {

            skip: !validParams || activeTab !== "raw",

        });

    const [
        syncTunnel,
        { isLoading: syncing },
    ] = useSyncCloudflareTunnelMutation();

    const backToTunnels = () => {

        const query = new URLSearchParams({
            accountId,
        });

        navigate(
            `/cloudflare/tunnels?${query.toString()}`
        );
    };

    const handleSync = async () => {

        try {

            await syncTunnel(params).unwrap();

            toast.success("Tunnel synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to synchronize tunnel"
                )
            );
        }
    };

    if (isLoading || (isFetching && !tunnel)) {

        return (
            <div className="space-y-5">

                <Skeleton className="h-16 w-full" />

                <Skeleton className="h-40 w-full" />

                <Skeleton className="h-72 w-full" />

            </div>
        );
    }

    if (!validParams || isError || !tunnel) {

        return (
            <Card>

                <CardContent className="flex flex-col items-center py-12">

                    <AlertCircle className="size-10 text-destructive" />

                    <h3 className="mt-4 font-semibold">
                        Unable to load tunnel
                    </h3>

                    <div className="mt-4 flex gap-2">

                        <Button
                            variant="outline"
                            onClick={backToTunnels}
                        >
                            Back to Tunnels
                        </Button>

                        {validParams && (

                            <Button onClick={() => refetch()}>
                                Retry
                            </Button>

                        )}

                    </div>

                </CardContent>

            </Card>
        );
    }

    const remotelyManaged =
        tunnel.configSource === "cloudflare" ||
        tunnel.remoteConfig === true;

    return (
        <div className="space-y-6">

            {/* PAGE HEADER */}

            <AppPageHeader
                title={tunnel.name}
                subtitle="Cloudflare tunnel management"
                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            onClick={backToTunnels}
                        >

                            <ArrowLeft className="size-4" />

                            Tunnels

                        </Button>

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

                            {syncing
                                ? "Synchronizing..."
                                : "Synchronize"
                            }

                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => setRenameOpen(true)}
                        >

                            <Pencil className="size-4" />

                            Rename

                        </Button>

                        <Button
                            variant="destructive"
                            onClick={() => setDeleteOpen(true)}
                        >

                            <Trash2 className="size-4" />

                            Delete

                        </Button>

                    </div>

                }
            />

            {/* TUNNEL PROFILE */}

            <Card>

                <CardContent className="flex flex-wrap items-center gap-5 p-5">

                    <div className="flex size-20 items-center justify-center rounded-2xl bg-orange-500/10">

                        <Network className="size-10 text-orange-500" />

                    </div>

                    <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-2">

                            <h2 className="text-xl font-semibold">
                                {tunnel.name}
                            </h2>

                            <TunnelStatusBadge
                                status={tunnel.status}
                            />

                            <Badge variant="outline">

                                {formatConfigSource(tunnel.configSource)}

                            </Badge>

                        </div>

                        <div className="mt-2 flex items-center gap-2">

                            <code className="break-all text-xs text-muted-foreground">

                                {tunnel.tunnelId}

                            </code>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                aria-label="Copy tunnel ID"
                                onClick={() =>
                                    copyToClipboard(
                                        tunnel.tunnelId,
                                        "Tunnel ID"
                                    )
                                }
                            >

                                <Copy className="size-3.5" />

                            </Button>

                        </div>

                        <button
                            className="mt-2 text-sm text-muted-foreground hover:text-primary"
                            onClick={() =>
                                navigate(
                                    `/cloudflare/accounts/`
                                    + encodeURIComponent(accountId)
                                )
                            }
                        >

                            Account: {
                                account.currentData?.name
                                ?? accountId
                            }

                        </button>

                    </div>

                </CardContent>

            </Card>

            {/* TABS */}

            <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className="space-y-4"
            >

                <div className="overflow-x-auto">

                    <TabsList>

                        <TabsTrigger value="overview">

                            <Info className="size-4" />

                            Overview

                        </TabsTrigger>

                        <TabsTrigger value="configuration">

                            <Globe className="size-4" />

                            Configuration

                        </TabsTrigger>

                        <TabsTrigger value="connections">

                            <Activity className="size-4" />

                            Connections

                        </TabsTrigger>

                        <TabsTrigger value="installation">

                            <Terminal className="size-4" />

                            Installation

                        </TabsTrigger>

                        <TabsTrigger value="raw">

                            <Code2 className="size-4" />

                            Raw JSON

                        </TabsTrigger>

                    </TabsList>

                </div>

                {/* OVERVIEW */}

                <TabsContent value="overview">

                    <div className="grid gap-4 lg:grid-cols-2">

                        <Card>

                            <CardHeader>

                                <CardTitle>
                                    Tunnel Information
                                </CardTitle>

                            </CardHeader>

                            <CardContent>

                                <DetailRow label="Database ID">
                                    {tunnel.id}
                                </DetailRow>

                                <DetailRow label="Tunnel Name">
                                    {tunnel.name}
                                </DetailRow>

                                <DetailRow label="Tunnel ID">
                                    {tunnel.tunnelId}
                                </DetailRow>

                                <DetailRow label="Account ID">
                                    {tunnel.accountId}
                                </DetailRow>

                                <DetailRow label="Tunnel Type">
                                    {formatTunnelType(tunnel.tunnelType)}
                                </DetailRow>

                                <DetailRow label="Configuration Source">
                                    {formatConfigSource(tunnel.configSource)}
                                </DetailRow>

                                <DetailRow label="Created At">
                                    {formatDate(tunnel.tunnelCreatedAt)}
                                </DetailRow>

                                <DetailRow label="Last Synchronized">
                                    {formatDate(tunnel.syncedAt)}
                                </DetailRow>

                            </CardContent>

                        </Card>

                        <Card>

                            <CardHeader>

                                <CardTitle>
                                    Connection Information
                                </CardTitle>

                            </CardHeader>

                            <CardContent>

                                <DetailRow label="Status">

                                    <TunnelStatusBadge
                                        status={tunnel.status}
                                    />

                                </DetailRow>

                                <DetailRow label="Connections Active At">

                                    {formatDate(tunnel.connectionsActiveAt)}

                                </DetailRow>

                                <DetailRow label="Connections Inactive At">

                                    {formatDate(tunnel.connectionsInactiveAt)}

                                </DetailRow>

                                <DetailRow label="Remote Configuration">

                                    <Badge variant="outline">

                                        {tunnel.remoteConfig === null
                                            ? "Unknown"
                                            : tunnel.remoteConfig
                                                ? "Enabled"
                                                : "Disabled"
                                        }

                                    </Badge>

                                </DetailRow>

                                <div className="mt-4 space-y-2 rounded-lg border bg-muted/30 p-3">

                                    <p className="text-xs text-muted-foreground">

                                        Tunnel DNS Target

                                    </p>

                                    <div className="flex items-center gap-2">

                                        <code className="min-w-0 flex-1 break-all text-xs">

                                            {tunnel.tunnelDomain}

                                        </code>

                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Copy DNS target"
                                            onClick={() =>
                                                copyToClipboard(
                                                    tunnel.tunnelDomain,
                                                    "Tunnel DNS target"
                                                )
                                            }
                                        >

                                            <Copy className="size-4" />

                                        </Button>

                                    </div>

                                </div>

                            </CardContent>

                        </Card>

                    </div>

                </TabsContent>

                {/* CONFIGURATION */}

                <TabsContent value="configuration">

                    {activeTab === "configuration" && (

                        <TunnelConfigurationPanel
                            key={`${accountId}:${tunnelId}`}
                            accountId={accountId}
                            tunnelId={tunnelId}
                            readOnly={!remotelyManaged}
                        />

                    )}

                </TabsContent>

                {/* CONNECTIONS */}

                <TabsContent value="connections">

                    {activeTab === "connections" && (

                        <TunnelConnectionsPanel
                            accountId={accountId}
                            tunnelId={tunnelId}
                        />

                    )}

                </TabsContent>

                {/* INSTALLATION */}

                <TabsContent value="installation">

                    {activeTab === "installation" && (

                        remotelyManaged ? (

                            <TunnelInstallationPanel
                                accountId={accountId}
                                tunnelId={tunnelId}
                            />

                        ) : (

                            <Card>

                                <CardContent className="py-8 text-center text-sm text-muted-foreground">

                                    Token-based installation is available
                                    for remotely managed tunnels.

                                </CardContent>

                            </Card>

                        )

                    )}

                </TabsContent>

                {/* RAW JSON */}

                <TabsContent value="raw">

                    <Card>

                        <CardHeader>

                            <div className="flex items-center justify-between gap-3">

                                <CardTitle>
                                    Raw Tunnel Metadata
                                </CardTitle>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={!details.currentData}
                                    onClick={() =>
                                        copyToClipboard(
                                            JSON.stringify(
                                                details.currentData,
                                                null,
                                                2
                                            ),
                                            "Tunnel JSON"
                                        )
                                    }
                                >

                                    <Copy className="size-4" />

                                    Copy JSON

                                </Button>

                            </div>

                        </CardHeader>

                        <CardContent>

                            {details.isLoading ? (

                                <Skeleton className="h-64 w-full" />

                            ) : details.isError ? (

                                <div className="space-y-3 py-8 text-center">

                                    <p className="text-sm text-destructive">
                                        Unable to load tunnel metadata.
                                    </p>

                                    <Button
                                        variant="outline"
                                        onClick={() => details.refetch()}
                                    >
                                        Retry
                                    </Button>

                                </div>

                            ) : (

                                <pre className="max-h-[600px] overflow-auto rounded-lg border bg-muted/40 p-4 text-xs leading-relaxed">

                                    {JSON.stringify(
                                        details.currentData,
                                        null,
                                        2
                                    )}

                                </pre>

                            )}

                        </CardContent>

                    </Card>

                </TabsContent>

            </Tabs>

            <RenameTunnelModal
                tunnel={tunnel}
                open={renameOpen}
                onOpenChange={setRenameOpen}
            />

            <DeleteTunnelModal
                tunnel={tunnel}
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                onDeleted={backToTunnels}
            />

        </div>
    );
}