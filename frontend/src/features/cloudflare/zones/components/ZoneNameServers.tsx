import {
    Server,
    Copy,
    RefreshCw,
    AlertTriangle,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    useTriggerCloudflareZoneActivationCheckMutation,
    useSyncCloudflareZoneMutation,
} from "../api/cloudflareZoneApi";

import {
    copyToClipboard,
    getErrorMessage,
} from "../utils/zone.utils";

import type {
    CloudflareZone,
} from "../types/zone.types";

interface NameserverListProps {

    title: string;

    nameservers?: string[] | null;
}

function NameserverList({
    title,
    nameservers,
}: NameserverListProps) {

    const servers = nameservers ?? [];

    return (
        <div className="space-y-3">

            <div className="flex items-center justify-between gap-2">

                <h3 className="text-sm font-medium">
                    {title}
                </h3>

                {servers.length > 0 && (

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                            copyToClipboard(
                                servers.join("\n"),
                                "Nameservers"
                            )
                        }
                    >

                        <Copy className="size-3.5" />

                        Copy All

                    </Button>

                )}

            </div>

            {servers.length === 0 ? (

                <p className="text-sm text-muted-foreground">
                    No nameservers available.
                </p>

            ) : servers.map((server) => (

                <div
                    key={server}
                    className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3"
                >

                    <Server className="size-4 shrink-0 text-muted-foreground" />

                    <code className="min-w-0 flex-1 break-all text-sm">
                        {server}
                    </code>

                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Copy ${server}`}
                        onClick={() =>
                            copyToClipboard(
                                server,
                                "Nameserver"
                            )
                        }
                    >

                        <Copy className="size-4" />

                    </Button>

                </div>

            ))}

        </div>
    );
}

interface ZoneNameServersProps {
    zone: CloudflareZone;
}

export function ZoneNameServers({
    zone,
}: ZoneNameServersProps) {

    const [
        checkActivation,
        { isLoading: checking },
    ] = useTriggerCloudflareZoneActivationCheckMutation();

    const [
        syncZone,
        { isLoading: syncing },
    ] = useSyncCloudflareZoneMutation();

    const params = {

        accountId: zone.accountId,

        zoneId: zone.zoneId,

    };

    const handleActivationCheck = async () => {

        try {

            await checkActivation(params).unwrap();

            toast.success(
                "Activation check requested. "
                + "DNS verification may take time."
            );

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to request activation check"
                )
            );

            return;
        }

        try {

            await syncZone(params).unwrap();

        } catch {

            toast.warning(
                "Activation requested, but local synchronization failed"
            );
        }
    };

    return (
        <div className="space-y-4">

            {zone.status === "pending" && zone.type === "full" && (

                <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">

                    <AlertTriangle className="size-5 shrink-0 text-amber-500" />

                    <div>

                        <p className="font-medium">
                            Domain activation pending
                        </p>

                        <p className="mt-1 text-sm text-muted-foreground">

                            Verify the assigned Cloudflare nameservers
                            at your domain registrar. Review existing DNS
                            records and DNSSEC configuration before
                            changing nameservers.

                        </p>

                    </div>

                </div>

            )}

            <Card>

                <CardHeader>

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <CardTitle>
                            Nameserver Configuration
                        </CardTitle>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={checking || syncing}
                            onClick={handleActivationCheck}
                        >

                            {checking || syncing
                                ? <Loader2 className="size-4 animate-spin" />
                                : <RefreshCw className="size-4" />
                            }

                            Check Activation

                        </Button>

                    </div>

                </CardHeader>

                <CardContent className="space-y-6">

                    <NameserverList
                        title="Assigned Cloudflare Nameservers"
                        nameservers={zone.nameServers}
                    />

                    <NameserverList
                        title="Original Nameservers"
                        nameservers={zone.originalNameServers}
                    />

                    <NameserverList
                        title="Vanity Nameservers"
                        nameservers={zone.vanityNameServers}
                    />

                </CardContent>

            </Card>

            <Card>

                <CardHeader>

                    <CardTitle>
                        Original DNS Provider
                    </CardTitle>

                </CardHeader>

                <CardContent className="grid gap-4 sm:grid-cols-2">

                    <div>

                        <p className="text-sm text-muted-foreground">
                            Registrar
                        </p>

                        <p className="mt-1 font-medium">
                            {zone.originalRegistrar ?? "Unknown"}
                        </p>

                    </div>

                    <div>

                        <p className="text-sm text-muted-foreground">
                            DNS Host
                        </p>

                        <p className="mt-1 font-medium">
                            {zone.originalDnsHost ?? "Unknown"}
                        </p>

                    </div>

                </CardContent>

            </Card>

        </div>
    );
}