import { useState } from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import {
    ArrowLeft,
    KeyRound,
    RefreshCw,
    Trash2,
    Copy,
} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
    useGetTailscaleAuthKeyQuery,
    useGetTailscaleAuthKeyDetailsQuery,
    useSyncTailscaleAuthKeyMutation,
} from "../api/tailscaleAuthKeyApi";

import AuthKeyStatusBadge
    from "../components/AuthKeyStatusBadge";

import RevokeAuthKeyModal
    from "../components/RevokeAuthKeyModal";

export default function TailscaleAuthKeyDetailsPage() {

    const navigate = useNavigate();

    const params = useParams<{
        accountId: string;
        keyId: string;
    }>();

    const accountId = Number(params.accountId);

    const keyId = params.keyId ?? "";

    const valid =
        Number.isSafeInteger(accountId) &&
        accountId > 0 &&
        Boolean(keyId);

    const args = { accountId, keyId };

    const [tab, setTab] = useState("overview");

    const [revokeOpen, setRevokeOpen] =
        useState(false);

    const {
        currentData: authKey,
        isLoading,
        isError,
    } = useGetTailscaleAuthKeyQuery(args, {
        skip: !valid,
    });

    const {
        currentData: liveDetails,
        isLoading: liveLoading,
        isError: liveError,
    } = useGetTailscaleAuthKeyDetailsQuery(args, {
        skip:
            !valid ||
            tab !== "live" ||
            authKey?.status !== "AVAILABLE",
    });

    const [sync, syncState] =
        useSyncTailscaleAuthKeyMutation();

    const handleSync = async () => {

        try {

            await sync(args).unwrap();

            toast.success("Auth key synchronized");

        } catch {

            toast.error("Unable to synchronize auth key");
        }
    };

    if (isLoading) {
        return <Skeleton className="h-96 rounded-xl" />;
    }

    if (!valid || isError || !authKey) {
        return <div>Unable to load auth key.</div>;
    }

    return (
        <div className="space-y-6">

            <AppPageHeader
                title={authKey.description || "Auth Key Details"}
                subtitle="Tailscale Authentication Key"
                actions={
                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            onClick={() =>
                                navigate(
                                    `/tailscale/auth-keys?accountId=${accountId}`
                                )
                            }
                        >
                            <ArrowLeft className="size-4" />
                            Back
                        </Button>

                        <Button
                            variant="outline"
                            disabled={
                                syncState.isLoading ||
                                authKey.status === "REVOKED"
                            }
                            onClick={handleSync}
                        >
                            <RefreshCw
                                className={`size-4 ${syncState.isLoading ? "animate-spin" : ""}`}
                            />
                            Sync
                        </Button>

                        <Button
                            variant="destructive"
                            disabled={authKey.status !== "AVAILABLE"}
                            onClick={() => setRevokeOpen(true)}
                        >
                            <Trash2 className="size-4" />
                            Revoke
                        </Button>

                    </div>
                }
            />

            <Card>

                <CardContent className="flex flex-wrap items-center gap-4 p-6">

                    <div className="rounded-xl bg-muted p-4">
                        <KeyRound className="size-10" />
                    </div>

                    <div className="min-w-0 flex-1">

                        <h2 className="text-xl font-semibold">
                            {authKey.description || "Authentication Key"}
                        </h2>

                        <p className="break-all font-mono text-sm text-muted-foreground">
                            {authKey.keyId}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">

                            <AuthKeyStatusBadge status={authKey.status} />

                            <Badge variant="outline">
                                {authKey.reusable === null
                                    ? "Unknown Type"
                                    : authKey.reusable
                                        ? "Reusable"
                                        : "Single-use"}
                            </Badge>

                            {authKey.ephemeral && (
                                <Badge variant="secondary">
                                    Ephemeral
                                </Badge>
                            )}

                        </div>

                    </div>

                </CardContent>

            </Card>

            <Tabs
                value={tab}
                onValueChange={setTab}
            >

                <TabsList>

                    <TabsTrigger value="overview">
                        Overview
                    </TabsTrigger>

                    <TabsTrigger value="capabilities">
                        Capabilities
                    </TabsTrigger>

                    <TabsTrigger value="live">
                        Live Details
                    </TabsTrigger>

                    <TabsTrigger value="raw">
                        Raw Metadata
                    </TabsTrigger>

                </TabsList>

                <TabsContent value="overview">

                    <Card>

                        <CardHeader>
                            <CardTitle>Key Information</CardTitle>
                        </CardHeader>

                        <CardContent className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

                            <Detail
                                label="Key ID"
                                value={authKey.keyId}
                                copyable
                            />

                            <Detail
                                label="Account ID"
                                value={String(authKey.accountId)}
                            />

                            <Detail
                                label="Description"
                                value={authKey.description}
                            />

                            <Detail
                                label="Created At"
                                value={formatDate(authKey.keyCreatedAt)}
                            />

                            <Detail
                                label="Expires At"
                                value={formatDate(authKey.expiresAt)}
                            />

                            <Detail
                                label="Revoked At"
                                value={formatDate(authKey.revokedAt)}
                            />

                            <Detail
                                label="Last Synchronized"
                                value={formatDate(authKey.syncedAt)}
                            />

                            <Detail
                                label="Secret Storage"
                                value="Not stored"
                            />

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="capabilities">

                    <Card>

                        <CardHeader>
                            <CardTitle>Device Capabilities</CardTitle>
                        </CardHeader>

                        <CardContent className="space-y-6">

                            <div className="grid gap-5 sm:grid-cols-3">

                                <Detail
                                    label="Reusable"
                                    value={formatBoolean(authKey.reusable)}
                                />

                                <Detail
                                    label="Ephemeral"
                                    value={formatBoolean(authKey.ephemeral)}
                                />

                                <Detail
                                    label="Preauthorized"
                                    value={formatBoolean(authKey.preauthorized)}
                                />

                            </div>

                            <div className="border-t pt-4">

                                <p className="mb-3 text-sm font-medium">
                                    Device Tags
                                </p>

                                <div className="flex flex-wrap gap-2">

                                    {authKey.tags?.length
                                        ? authKey.tags.map(tag => (
                                            <Badge
                                                key={tag}
                                                variant="secondary"
                                            >
                                                {tag}
                                            </Badge>
                                        ))
                                        : <p>No tags assigned.</p>}

                                </div>

                            </div>

                        </CardContent>

                    </Card>

                </TabsContent>

                <TabsContent value="live">

                    {authKey.status !== "AVAILABLE" ? (

                        <p className="rounded-lg border p-5 text-sm">
                            Live details may not be available for inactive keys.
                        </p>

                    ) : liveLoading ? (

                        <Skeleton className="h-64" />

                    ) : liveError ? (

                        <p>Unable to retrieve live key metadata.</p>

                    ) : (

                        <pre className="max-h-[600px] overflow-auto rounded-lg border bg-muted p-4 text-xs">
                            {JSON.stringify(liveDetails, null, 2)}
                        </pre>

                    )}

                </TabsContent>

                <TabsContent value="raw">

                    <pre className="max-h-[600px] overflow-auto rounded-lg border bg-muted p-4 text-xs">
                        {JSON.stringify(authKey, null, 2)}
                    </pre>

                </TabsContent>

            </Tabs>

            <RevokeAuthKeyModal
                authKey={revokeOpen ? authKey : null}
                onClose={() => setRevokeOpen(false)}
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