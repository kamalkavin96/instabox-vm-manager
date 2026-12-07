import { useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import {
    ArrowLeft,
    Network,
    Monitor,
    KeyRound,
    Route,
    Globe,
    Shield,
    Users,
    Webhook,
    Pencil,
    Trash2,
    ShieldCheck,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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
    useGetTailscaleAccountQuery,
    useVerifyTailscaleAccountMutation,
    useDeleteTailscaleAccountMutation,
} from "../api/tailscaleAccountApi";

import TailscaleAccountFormModal
    from "../components/TailscaleAccountFormModal";

import SyncTailscaleAccountsButton
    from "../components/SyncTailscaleAccountsButton";

import {
    useGetTailscaleDevicesByAccountQuery,
    SyncTailscaleDevicesButton,
} from "../../devices";

import {
    useGetTailscaleAuthKeysByAccountQuery,
    SyncAuthKeysButton,
} from "../../auth-keys";

import {
    useGetTailscaleDnsByAccountQuery,
    SyncDnsButton,
} from "../../dns";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";


interface ResourceItem {
    title: string;
    icon: LucideIcon;
    count?: number;
    description: string;
    loading?: boolean;
    error?: boolean;
    onClick?: () => void;
    actions?: ReactNode;
}

export default function TailscaleAccountDetailsPage() {

    const navigate = useNavigate();

    const { accountId } = useParams();

    const id = Number(accountId);

    const validId =
        Number.isSafeInteger(id) && id > 0;

    const [editOpen, setEditOpen] = useState(false);

    const {
        currentData: account,
        isLoading,
        isError,
        refetch,
    } = useGetTailscaleAccountQuery(id, {
        skip: !validId,
    });

    // ##########################################
    //  Query
    // ##########################################

    const {
        currentData: devices = [],
        isLoading: devicesLoading,
        isError: devicesError,
    } = useGetTailscaleDevicesByAccountQuery(id, {
        skip: !validId || !account,
    });

    const {
        currentData: authKeys = [],
        isLoading: authKeysLoading,
        isError: authKeysError,
    } = useGetTailscaleAuthKeysByAccountQuery(id, {
        skip: !validId || !account,
    });

    const {
        currentData: dnsConfig,
        isLoading: dnsLoading,
        isError: dnsError,
        error: dnsQueryError,
    } = useGetTailscaleDnsByAccountQuery(id, {
        skip: !validId || !account,
    });

    const dnsNotSynced =
        dnsQueryError &&
        "status" in dnsQueryError &&
        dnsQueryError.status === 404;

    const availableAuthKeyCount = authKeys.filter(
        key => key.status === "AVAILABLE"
    ).length;

    const [verify, verifyState] =
        useVerifyTailscaleAccountMutation();

    const [remove, removeState] =
        useDeleteTailscaleAccountMutation();

    const handleVerify = async () => {

        try {

            await verify(id).unwrap();

            toast.success("Credentials verified");

        } catch {

            toast.error("Credential verification failed");
        }
    };

    const handleDelete = async () => {

        if (!account) return;

        const confirmed = window.confirm(
            `Remove ${account.accountName} from Cloud Manager? ` +
            "The actual Tailnet will not be deleted."
        );

        if (!confirmed) return;

        try {

            await remove(id).unwrap();

            toast.success("Account removed");

            navigate("/tailscale/accounts");

        } catch {

            toast.error("Unable to remove account");
        }
    };

    if (isLoading) {

        return (

            <div className="flex justify-center p-12">

                <Loader2 className="size-8 animate-spin" />

            </div>
        );
    }

    if (!validId || isError || !account) {

        return <div>Unable to load Tailscale account.</div>;
    }

    const resources: ResourceItem[] = [
        {
            title: "Devices",
            icon: Monitor,
            count: devices.length,
            description: "Manage registered Tailnet devices",
            loading: devicesLoading,
            error: devicesError,
            onClick: () =>
                navigate(`/tailscale/devices?accountId=${id}`),
            actions: (
                <SyncTailscaleDevicesButton
                    accountId={id}
                    label="Sync"
                />
            ),
        },
        {
            title: "Auth Keys",
            icon: KeyRound,
            count: availableAuthKeyCount,
            description: "Generate and manage device authentication keys",
            loading: authKeysLoading,
            error: authKeysError,

            onClick: () =>
                navigate(`/tailscale/auth-keys?accountId=${id}`),

            actions: (
                <SyncAuthKeysButton
                    accountId={id}
                    label="Sync"
                />
            ),
        },
        {
            title: "Subnet Routes",
            icon: Route,
            description: "Manage approved network routes",
        },
        {
            title: "DNS",
            icon: Globe,

            description: dnsConfig
                ? `MagicDNS ${dnsConfig.magicDnsEnabled
                    ? "Enabled"
                    : "Disabled"
                }`
                : "Manage Tailnet DNS configurations",

            count: dnsConfig
                ? dnsConfig.nameservers.length +
                Object.keys(dnsConfig.splitDns).length
                : undefined,

            loading: dnsLoading,

            error: dnsError && !dnsNotSynced,

            onClick: () =>
                navigate(`/tailscale/dns/${id}`),

            actions: (
                <SyncDnsButton
                    accountId={id}
                    label="Sync"
                />
            ),
        },
        {
            title: "Access Policies",
            icon: Shield,
            description: "Manage ACLs and access grants",
        },
        {
            title: "Users",
            icon: Users,
            description: "Manage Tailnet users",
        },
        {
            title: "Webhooks",
            icon: Webhook,
            description: "Manage network event notifications",
        },
    ];

    return (

        <div className="space-y-6">

            <AppPageHeader
                title={account.accountName}
                subtitle={account.tailnet}
                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            onClick={() => navigate("/tailscale/accounts")}
                        >

                            <ArrowLeft className="size-4" />

                            Back

                        </Button>

                        <SyncTailscaleAccountsButton accountId={id} />

                        <Button
                            variant="outline"
                            onClick={() => setEditOpen(true)}
                        >

                            <Pencil className="size-4" />

                            Edit

                        </Button>

                        <Button
                            variant="destructive"
                            disabled={removeState.isLoading}
                            onClick={handleDelete}
                        >

                            <Trash2 className="size-4" />

                            Remove

                        </Button>

                    </div>
                }
            />

            <Card>

                <CardContent className="flex flex-wrap items-center
                    justify-between gap-4 p-6">

                    <div className="flex items-center gap-4">

                        <div className="rounded-xl bg-muted p-4">

                            <Network className="size-9" />

                        </div>

                        <div>

                            <h2 className="text-xl font-semibold">

                                {account.accountName}

                            </h2>

                            <p className="text-muted-foreground">

                                {account.tailnet}

                            </p>

                            <div className="mt-2 flex gap-2">

                                <Badge variant={
                                    account.credentialsVerified
                                        ? "secondary"
                                        : "destructive"
                                }>

                                    {account.credentialsVerified
                                        ? "Verified"
                                        : "Unverified"}

                                </Badge>

                                <Badge variant="outline">

                                    {account.authenticationType}

                                </Badge>

                            </div>

                        </div>

                    </div>

                    <Button
                        variant="outline"
                        disabled={verifyState.isLoading}
                        onClick={handleVerify}
                    >

                        <ShieldCheck className="size-4" />

                        Verify Credentials

                    </Button>

                </CardContent>

            </Card>

            <Tabs defaultValue="overview">

                <TabsList>

                    <TabsTrigger value="overview">
                        Overview
                    </TabsTrigger>

                    <TabsTrigger value="credentials">
                        Credentials
                    </TabsTrigger>

                    <TabsTrigger value="resources">
                        Resources
                    </TabsTrigger>

                    <TabsTrigger value="raw">
                        Raw JSON
                    </TabsTrigger>

                </TabsList>

                <TabsContent value="overview">

                    <Card>

                        <CardHeader>

                            <CardTitle>Account Information</CardTitle>

                        </CardHeader>

                        <CardContent className="grid gap-5 sm:grid-cols-2">

                            <Detail label="Account ID" value={account.id} />

                            <Detail label="Tailnet" value={account.tailnet} />

                            <Detail
                                label="Account Name"
                                value={account.accountName}
                            />

                            <Detail
                                label="Registered Devices"
                                value={account.deviceCount}
                            />

                            <Detail
                                label="Created At"
                                value={account.createdAt}
                            />

                            <Detail
                                label="Last Sync"
                                value={account.syncedAt}
                            />

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="credentials">

                    <Card>

                        <CardHeader>

                            <CardTitle>Credential Information</CardTitle>

                        </CardHeader>

                        <CardContent className="grid gap-5 sm:grid-cols-2">

                            <Detail
                                label="Authentication"
                                value={account.authenticationType}
                            />

                            <Detail
                                label="Credential Storage"
                                value="AES-256-GCM Encrypted"
                            />

                            <Detail
                                label="Last Verified"
                                value={account.verifiedAt}
                            />

                            <Detail
                                label="Token Expiration"
                                value={
                                    account.authenticationType === "OAUTH_CLIENT"
                                        ? "Automatically renewed"
                                        : account.tokenExpiresAt ?? "Not recorded"
                                }
                            />

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="resources">

                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                        {resources.map(resource => (

                            <Card key={resource.title}>

                                <CardContent className="space-y-3 p-5">

                                    <div className="flex items-center justify-between">

                                        <resource.icon className="size-6" />

                                        <Badge variant="outline">

                                            {resource.onClick
                                                ? "Available"
                                                : "Coming Soon"}

                                        </Badge>

                                    </div>

                                    <h3 className="font-semibold">
                                        {resource.title}
                                    </h3>

                                    {resource.loading ? (

                                        <p className="text-sm text-muted-foreground">
                                            Loading...
                                        </p>

                                    ) : resource.error ? (

                                        <p className="text-sm text-destructive">
                                            Unable to load
                                        </p>

                                    ) : resource.count !== undefined ? (

                                        <p className="text-3xl font-bold">
                                            {resource.count}
                                        </p>

                                    ) : null}

                                    <p className="text-sm text-muted-foreground">
                                        {resource.description}
                                    </p>

                                    <div className="flex gap-2">

                                        {resource.actions}

                                        <Button
                                            variant="outline"
                                            className="flex-1"
                                            disabled={!resource.onClick}
                                            onClick={resource.onClick}
                                        >
                                            Manage
                                        </Button>

                                    </div>

                                </CardContent>

                            </Card>

                        ))}

                    </div>

                </TabsContent>

                <TabsContent value="raw">

                    <pre className="overflow-auto rounded-lg border
                        bg-muted p-4 text-xs">

                        {JSON.stringify(account, null, 2)}

                    </pre>

                </TabsContent>

            </Tabs>

            <TailscaleAccountFormModal
                open={editOpen}
                account={account}
                onClose={() => setEditOpen(false)}
                onSuccess={() => refetch()}
            />

        </div>
    );
}

function Detail({

    label,
    value,

}: {

    label: string;
    value: string | number | null;

}) {

    return (

        <div className="space-y-1">

            <p className="text-sm text-muted-foreground">

                {label}

            </p>

            <p className="break-all text-sm font-medium">

                {value ?? "—"}

            </p>

        </div>
    );
}