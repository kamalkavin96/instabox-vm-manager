import { useState } from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    ArrowLeft,
    Monitor,
    RefreshCw,
    Pencil,
    Trash2,
    Copy,
    Shield,
    KeyRound,
    Tags,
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
    useGetTailscaleDeviceQuery,
    useGetTailscaleDeviceDetailsQuery,
    useSyncTailscaleDeviceMutation,
} from "../api/tailscaleDeviceApi";

import type { DeviceManageAction }
    from "../types/tailscaleDevice.types";

import TailscaleDeviceStatusBadge
    from "../components/TailscaleDeviceStatusBadge";

import TailscaleDeviceManageModal
    from "../components/TailscaleDeviceManageModal";

import TailscaleDeviceRoutes
    from "../components/TailscaleDeviceRoutes";

export default function TailscaleDeviceDetailsPage() {

    const navigate = useNavigate();

    const params = useParams<{
        accountId: string;
        deviceId: string;
    }>();

    const accountId = Number(params.accountId);

    const deviceId = params.deviceId ?? "";

    const valid =
        Number.isSafeInteger(accountId) &&
        accountId > 0 &&
        Boolean(deviceId);

    const args = { accountId, deviceId };

    const [tab, setTab] = useState("overview");

    const [action, setAction] =
        useState<DeviceManageAction | null>(null);

    const {
        currentData: device,
        isLoading,
        isError,
    } = useGetTailscaleDeviceQuery(args, {
        skip: !valid,
    });

    const {
        currentData: raw,
        isLoading: rawLoading,
        isError: rawError,
    } = useGetTailscaleDeviceDetailsQuery(args, {
        skip: !valid || tab !== "raw",
    });

    const [sync, syncState] =
        useSyncTailscaleDeviceMutation();

    const handleSync = async () => {

        try {

            await sync(args).unwrap();

            toast.success("Device synchronized");

        } catch {

            toast.error("Unable to synchronize device");
        }
    };

    if (isLoading) {
        return <Skeleton className="h-96 rounded-xl" />;
    }

    if (!valid || isError || !device) {
        return <div>Unable to load device.</div>;
    }

    return (
        <div className="space-y-6">

            <AppPageHeader
                title={device.hostname ?? device.name ?? device.deviceId}
                subtitle="Tailscale Device Management"
                actions={
                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate("/tailscale/devices")
                            }
                        >
                            <ArrowLeft className="size-4" />
                            Back
                        </Button>

                        <Button
                            variant="outline"
                            disabled={syncState.isLoading}
                            onClick={handleSync}
                        >
                            <RefreshCw
                                className={`size-4 ${syncState.isLoading ? "animate-spin" : ""}`}
                            />
                            Sync
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => setAction("rename")}
                        >
                            <Pencil className="size-4" />
                            Rename
                        </Button>

                        <Button
                            variant="destructive"
                            onClick={() => setAction("delete")}
                        >
                            <Trash2 className="size-4" />
                            Remove
                        </Button>

                    </div>
                }
            />

            <Card>

                <CardContent className="flex flex-wrap items-center justify-between gap-5 p-6">

                    <div className="flex items-center gap-4">

                        <div className="rounded-xl bg-muted p-4">
                            <Monitor className="size-10" />
                        </div>

                        <div>

                            <h2 className="text-xl font-semibold">
                                {device.hostname ?? device.name}
                            </h2>

                            <p className="break-all text-sm text-muted-foreground">
                                {device.name}
                            </p>

                            <div className="mt-2 flex flex-wrap gap-2">

                                <TailscaleDeviceStatusBadge
                                    authorized={device.authorized}
                                    expiresAt={device.expiresAt}
                                    keyExpiryDisabled={device.keyExpiryDisabled}
                                />

                                <Badge variant="outline">
                                    {device.os ?? "Unknown OS"}
                                </Badge>

                                {device.updateAvailable && (
                                    <Badge variant="secondary">
                                        Update Available
                                    </Badge>
                                )}

                            </div>

                        </div>

                    </div>

                    <div>
                        <p className="text-xs text-muted-foreground">
                            Tailscale IPv4
                        </p>

                        <p className="font-mono text-2xl font-bold">
                            {device.ipv4 ?? "—"}
                        </p>
                    </div>

                </CardContent>

            </Card>

            <Tabs
                value={tab}
                onValueChange={setTab}
            >

                <TabsList className="h-auto flex-wrap">

                    <TabsTrigger value="overview">
                        Overview
                    </TabsTrigger>

                    <TabsTrigger value="network">
                        Network
                    </TabsTrigger>

                    <TabsTrigger value="routes">
                        Subnet Routes
                    </TabsTrigger>

                    <TabsTrigger value="exit">
                        Exit Node
                    </TabsTrigger>

                    <TabsTrigger value="tags">
                        Tags
                    </TabsTrigger>

                    <TabsTrigger value="security">
                        Security
                    </TabsTrigger>

                    <TabsTrigger value="raw">
                        Raw JSON
                    </TabsTrigger>

                </TabsList>

                <TabsContent value="overview">

                    <Card>

                        <CardHeader>
                            <CardTitle>Device Information</CardTitle>
                        </CardHeader>

                        <CardContent className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

                            <Detail label="Device ID" value={device.deviceId} copyable />

                            <Detail label="Node ID" value={device.nodeId} copyable />

                            <Detail label="Hostname" value={device.hostname} />

                            <Detail label="Device Name" value={device.name} />

                            <Detail label="User" value={device.user} />

                            <Detail label="Operating System" value={device.os} />

                            <Detail label="Client Version" value={device.clientVersion} />

                            <Detail label="Created" value={formatDate(device.deviceCreatedAt)} />

                            <Detail label="Last Seen" value={formatDate(device.lastSeen)} />

                            <Detail label="Last Sync" value={formatDate(device.syncedAt)} />

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="network">

                    <Card>

                        <CardHeader>
                            <CardTitle>Network Information</CardTitle>
                        </CardHeader>

                        <CardContent className="grid gap-5 sm:grid-cols-2">

                            <Detail
                                label="IPv4 Address"
                                value={device.ipv4}
                                copyable
                            />

                            <Detail
                                label="IPv6 Address"
                                value={device.ipv6}
                                copyable
                            />

                            <Detail
                                label="DNS Name"
                                value={device.name}
                                copyable
                            />

                            <Detail
                                label="Blocks Incoming Connections"
                                value={formatBoolean(device.blocksIncomingConnections)}
                            />

                            <Detail
                                label="External Device"
                                value={formatBoolean(device.isExternal)}
                            />

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="routes">

                    {tab === "routes" && (
                        <TailscaleDeviceRoutes
                            {...args}
                            mode="subnet"
                        />
                    )}

                </TabsContent>

                <TabsContent value="exit">

                    {tab === "exit" && (
                        <TailscaleDeviceRoutes
                            {...args}
                            mode="exit"
                        />
                    )}

                </TabsContent>

                <TabsContent value="tags">

                    <Card>

                        <CardHeader className="flex flex-row items-center justify-between">

                            <CardTitle>Device Tags</CardTitle>

                            <Button
                                variant="outline"
                                onClick={() => setAction("tags")}
                            >
                                <Tags className="size-4" />
                                Manage Tags
                            </Button>

                        </CardHeader>

                        <CardContent className="flex flex-wrap gap-2">

                            {device.tags?.length
                                ? device.tags.map(tag => (
                                    <Badge
                                        key={tag}
                                        variant="secondary"
                                    >
                                        {tag}
                                    </Badge>
                                ))
                                : <p>No tags assigned.</p>}

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="security">

                    <Card>

                        <CardHeader>
                            <CardTitle>Device Security</CardTitle>
                        </CardHeader>

                        <CardContent className="space-y-6">

                            <div className="grid gap-5 sm:grid-cols-2">

                                <Detail
                                    label="Authorized"
                                    value={formatBoolean(device.authorized)}
                                />

                                <Detail
                                    label="Key Expiry Disabled"
                                    value={formatBoolean(device.keyExpiryDisabled)}
                                />

                                <Detail
                                    label="Key Expires At"
                                    value={formatDate(device.expiresAt)}
                                />

                            </div>

                            <div className="flex flex-wrap gap-2 border-t pt-4">

                                <Button
                                    variant="outline"
                                    disabled={device.authorized === null}
                                    onClick={() =>
                                        setAction("authorization")
                                    }
                                >
                                    <Shield className="size-4" />

                                    {device.authorized
                                        ? "Deauthorize"
                                        : "Authorize"}

                                </Button>

                                <Button
                                    variant="outline"
                                    disabled={device.keyExpiryDisabled === null}
                                    onClick={() =>
                                        setAction("key-expiry")
                                    }
                                >
                                    <KeyRound className="size-4" />

                                    {device.keyExpiryDisabled
                                        ? "Enable Key Expiry"
                                        : "Disable Key Expiry"}

                                </Button>

                                <Button
                                    variant="destructive"
                                    onClick={() => setAction("expire")}
                                >
                                    Expire Key
                                </Button>

                            </div>

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="raw">

                    {rawLoading ? (

                        <Skeleton className="h-80" />

                    ) : rawError ? (

                        <p>Unable to load live device details.</p>

                    ) : (

                        <pre className="max-h-[650px] overflow-auto rounded-lg border bg-muted p-4 text-xs">
                            {JSON.stringify(raw, null, 2)}
                        </pre>

                    )}

                </TabsContent>

            </Tabs>

            <TailscaleDeviceManageModal
                device={device}
                action={action}
                onClose={() => setAction(null)}
                onDeleted={() =>
                    navigate("/tailscale/devices")
                }
            />

        </div>
    );
}

function formatDate(value: string | null) {

    return value
        ? new Date(value).toLocaleString()
        : "—";
}

function formatBoolean(value: boolean | null) {

    return value === null
        ? "Unknown"
        : value ? "Yes" : "No";
}

function Detail({
    label,
    value,
    copyable,
}: {
    label: string;
    value: string | null;
    copyable?: boolean;
}) {

    const copy = async () => {

        if (!value) return;

        try {

            await navigator.clipboard.writeText(value);

            toast.success("Copied");

        } catch {

            toast.error("Unable to copy");
        }
    };

    return (
        <div className="min-w-0 space-y-1">

            <p className="text-sm text-muted-foreground">
                {label}
            </p>

            <div className="flex items-center gap-2">

                <p className="break-all text-sm font-medium">
                    {value ?? "—"}
                </p>

                {copyable && value && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0"
                        onClick={copy}
                    >
                        <Copy className="size-3" />
                    </Button>
                )}

            </div>

        </div>
    );
}