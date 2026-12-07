import {
    useState,
    type ReactNode,
} from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    Globe,
    ArrowLeft,
    Copy,
    RefreshCw,
    Settings2,
    Trash2,
    AlertCircle,
    ShieldCheck,
    Network,
    Database,
    Server,
    Code2,
    Info,
    ArrowUpRight,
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
    useGetCloudflareZoneQuery,
    useGetCloudflareZoneDetailsQuery,
    useSyncCloudflareZoneMutation,
} from "../api/cloudflareZoneApi";

import {
    useGetCloudflareAccountQuery,
} from "../../accounts/api/cloudflareAccountApi";

import { ZoneStatusBadge } from "../components/ZoneStatusBadge";
import { UpdateZoneModal } from "../components/UpdateZoneModal";
import { DeleteZoneModal } from "../components/DeleteZoneModal";
import { ZoneNameServers } from "../components/ZoneNameServers";
import { ZoneSettingsForm } from "../components/ZoneSettingsForm";

import {
    copyToClipboard,
    formatDate,
    formatZoneType,
    formatDevelopmentMode,
    getErrorMessage,
} from "../utils/zone.utils";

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

export default function CloudflareZoneDetailsPage() {

    const navigate = useNavigate();

    const {
        accountId = "",
        zoneId = "",
    } = useParams<{
        accountId: string;
        zoneId: string;
    }>();

    const params = {

        accountId,

        zoneId,

    };

    const validParams =
        Boolean(accountId && zoneId);

    const [activeTab, setActiveTab] =
        useState("overview");

    const [updateOpen, setUpdateOpen] =
        useState(false);

    const [deleteOpen, setDeleteOpen] =
        useState(false);

    const zoneQuery =
        useGetCloudflareZoneQuery(params, {

            skip: !validParams,

        });

    const zone = zoneQuery.currentData;

    const accountQuery =
        useGetCloudflareAccountQuery(accountId, {

            skip: !accountId,

        });

    const detailsQuery =
        useGetCloudflareZoneDetailsQuery(params, {

            skip: !validParams || activeTab !== "raw",

        });

    const [
        syncZone,
        { isLoading: syncing },
    ] = useSyncCloudflareZoneMutation();

    const backToZones = () => {

        const query = new URLSearchParams({
            accountId,
        });

        navigate(
            `/cloudflare/zones?${query.toString()}`
        );
    };

    const handleSync = async () => {

        try {

            await syncZone(params).unwrap();

            toast.success("Zone synchronized");

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to synchronize zone"
                )
            );
        }
    };

    const openDnsRecords = () => {

        const query = new URLSearchParams({

            accountId,

            zoneId,

        });

        navigate(
            `/cloudflare/dns-records?${query.toString()}`
        );
    };

    if (
        zoneQuery.isLoading ||
        (zoneQuery.isFetching && !zone)
    ) {

        return (
            <div className="space-y-5">

                <Skeleton className="h-16 w-full" />

                <Skeleton className="h-40 w-full" />

                <Skeleton className="h-72 w-full" />

            </div>
        );
    }

    if (!validParams || zoneQuery.isError || !zone) {

        return (
            <Card>

                <CardContent className="flex flex-col items-center py-12">

                    <AlertCircle className="size-10 text-destructive" />

                    <h3 className="mt-4 font-semibold">
                        Unable to load zone
                    </h3>

                    <div className="mt-4 flex gap-2">

                        <Button
                            variant="outline"
                            onClick={backToZones}
                        >
                            Back to Zones
                        </Button>

                        {validParams && (

                            <Button
                                onClick={() => zoneQuery.refetch()}
                            >
                                Retry
                            </Button>

                        )}

                    </div>

                </CardContent>

            </Card>
        );
    }

    return (
        <div className="space-y-6">

            {/* PAGE HEADER */}

            <AppPageHeader
                title={zone.name}
                subtitle="Cloudflare zone management"
                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            onClick={backToZones}
                        >

                            <ArrowLeft className="size-4" />

                            Zones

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
                            onClick={() => setUpdateOpen(true)}
                        >

                            <Settings2 className="size-4" />

                            Update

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

            {/* ZONE PROFILE */}

            <Card>

                <CardContent className="flex flex-wrap items-center gap-5 p-5">

                    <div className="flex size-20 items-center justify-center rounded-2xl bg-orange-500/10">

                        <Globe className="size-10 text-orange-500" />

                    </div>

                    <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-2">

                            <h2 className="text-xl font-semibold">

                                {zone.name}

                            </h2>

                            <ZoneStatusBadge
                                status={zone.status}
                                paused={zone.paused}
                            />

                            <Badge variant="secondary">

                                {zone.planName ?? "Unknown Plan"}

                            </Badge>

                        </div>

                        <div className="mt-2 flex items-center gap-2">

                            <code className="break-all text-xs text-muted-foreground">

                                {zone.zoneId}

                            </code>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                aria-label="Copy zone ID"
                                onClick={() =>
                                    copyToClipboard(
                                        zone.zoneId,
                                        "Zone ID"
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

                                accountQuery.currentData?.name
                                ?? zone.accountName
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

                        <TabsTrigger value="nameservers">

                            <Server className="size-4" />

                            Nameservers

                        </TabsTrigger>

                        <TabsTrigger value="dns">

                            <Globe className="size-4" />

                            DNS Records

                        </TabsTrigger>

                        <TabsTrigger value="ssl">

                            <ShieldCheck className="size-4" />

                            SSL/TLS

                        </TabsTrigger>

                        <TabsTrigger value="network">

                            <Network className="size-4" />

                            Network

                        </TabsTrigger>

                        <TabsTrigger value="caching">

                            <Database className="size-4" />

                            Caching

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
                                    Zone Information
                                </CardTitle>

                            </CardHeader>

                            <CardContent>

                                <DetailRow label="Database ID">
                                    {zone.id}
                                </DetailRow>

                                <DetailRow label="Domain Name">
                                    {zone.name}
                                </DetailRow>

                                <DetailRow label="Zone ID">
                                    {zone.zoneId}
                                </DetailRow>

                                <DetailRow label="Account ID">
                                    {zone.accountId}
                                </DetailRow>

                                <DetailRow label="Zone Type">
                                    {formatZoneType(zone.type)}
                                </DetailRow>

                                <DetailRow label="Plan">
                                    {zone.planName ?? "Unknown"}
                                </DetailRow>

                                <DetailRow label="Plan ID">
                                    {zone.planId ?? "—"}
                                </DetailRow>

                                <DetailRow label="Status">

                                    <ZoneStatusBadge
                                        status={zone.status}
                                        paused={zone.paused}
                                    />

                                </DetailRow>

                            </CardContent>

                        </Card>

                        <Card>

                            <CardHeader>

                                <CardTitle>
                                    Configuration Information
                                </CardTitle>

                            </CardHeader>

                            <CardContent>

                                <DetailRow label="Cloudflare Paused">

                                    {zone.paused == null
                                        ? "Unknown"
                                        : zone.paused
                                            ? "Yes"
                                            : "No"
                                    }

                                </DetailRow>

                                <DetailRow label="Development Mode">

                                    {formatDevelopmentMode(
                                        zone.developmentMode
                                    )}

                                </DetailRow>

                                <DetailRow label="Assigned Nameservers">

                                    {zone.nameServers?.length ?? 0}

                                </DetailRow>

                                <DetailRow label="Original Registrar">

                                    {zone.originalRegistrar ?? "Unknown"}

                                </DetailRow>

                                <DetailRow label="Original DNS Host">

                                    {zone.originalDnsHost ?? "Unknown"}

                                </DetailRow>

                                <DetailRow label="Created At">

                                    {formatDate(zone.zoneCreatedAt)}

                                </DetailRow>

                                <DetailRow label="Activated At">

                                    {formatDate(zone.zoneActivatedAt)}

                                </DetailRow>

                                <DetailRow label="Updated At">

                                    {formatDate(zone.zoneUpdatedAt)}

                                </DetailRow>

                                <DetailRow label="Last Synchronized">

                                    {formatDate(zone.syncedAt)}

                                </DetailRow>

                                <p className="mt-3 text-xs text-muted-foreground">

                                    Overview values are from the local
                                    synchronized inventory. Open the
                                    settings tabs for live configuration.

                                </p>

                            </CardContent>

                        </Card>

                    </div>

                </TabsContent>

                {/* NAMESERVERS */}

                <TabsContent value="nameservers">

                    <ZoneNameServers zone={zone} />

                </TabsContent>

                {/* DNS RECORDS */}

                <TabsContent value="dns">

                    <Card>

                        <CardContent className="flex flex-col items-center py-12">

                            <Globe className="size-12 text-orange-500" />

                            <h3 className="mt-4 text-lg font-semibold">

                                DNS Records

                            </h3>

                            <p className="mt-2 text-center text-sm text-muted-foreground">

                                Manage A, AAAA, CNAME, MX, TXT and
                                other DNS records for {zone.name}.

                            </p>

                            <Button
                                className="mt-5"
                                onClick={openDnsRecords}
                            >

                                Manage DNS Records

                                <ArrowUpRight className="size-4" />

                            </Button>

                        </CardContent>

                    </Card>

                </TabsContent>

                {/* SSL/TLS */}

                <TabsContent value="ssl">

                    {activeTab === "ssl" && (

                        <ZoneSettingsForm
                            {...params}
                            category="ssl"
                        />

                    )}

                </TabsContent>

                {/* NETWORK */}

                <TabsContent value="network">

                    {activeTab === "network" && (

                        <ZoneSettingsForm
                            {...params}
                            category="network"
                        />

                    )}

                </TabsContent>

                {/* CACHING */}

                <TabsContent value="caching">

                    {activeTab === "caching" && (

                        <ZoneSettingsForm
                            {...params}
                            category="caching"
                        />

                    )}

                </TabsContent>

                {/* RAW JSON */}

                <TabsContent value="raw">

                    <Card>

                        <CardHeader>

                            <div className="flex items-center justify-between gap-3">

                                <CardTitle>
                                    Raw Zone Metadata
                                </CardTitle>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={!detailsQuery.currentData}
                                    onClick={() =>
                                        copyToClipboard(
                                            JSON.stringify(
                                                detailsQuery.currentData,
                                                null,
                                                2
                                            ),
                                            "Zone JSON"
                                        )
                                    }
                                >

                                    <Copy className="size-4" />

                                    Copy JSON

                                </Button>

                            </div>

                        </CardHeader>

                        <CardContent>

                            {detailsQuery.isLoading ? (

                                <Skeleton className="h-64 w-full" />

                            ) : detailsQuery.isError ? (

                                <div className="space-y-3 py-8 text-center">

                                    <p className="text-sm text-destructive">

                                        Unable to load zone metadata.

                                    </p>

                                    <Button
                                        variant="outline"
                                        onClick={() => detailsQuery.refetch()}
                                    >

                                        Retry

                                    </Button>

                                </div>

                            ) : (

                                <pre className="max-h-[600px] overflow-auto rounded-lg border bg-muted/40 p-4 text-xs leading-relaxed">

                                    {JSON.stringify(
                                        detailsQuery.currentData,
                                        null,
                                        2
                                    )}

                                </pre>

                            )}

                        </CardContent>

                    </Card>

                </TabsContent>

            </Tabs>

            <UpdateZoneModal
                zone={zone}
                open={updateOpen}
                onOpenChange={setUpdateOpen}
            />

            <DeleteZoneModal
                zone={zone}
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                onDeleted={backToZones}
            />

        </div>
    );
}